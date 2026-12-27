"""
Security, Compression, Rate Limiting, and Idempotency Middleware for AKV Nuditaranga.
"""

import hashlib
import json
import time
import brotli
from fastapi import Request
from fastapi.responses import JSONResponse, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send
from ..cache import fast_cache
from ..config import settings


def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adds strict security headers (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy)."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("X-XSS-Protection", "1; mode=block")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(self), microphone=(), geolocation=(), payment=()",
        )
        if settings.ENVIRONMENT == "production" or request.url.scheme == "https":
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains; preload",
            )
        # CSP allowing self, Supabase storage, Google Fonts, and Unsplash
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; "
            "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://*.vercel.app; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "script-src 'self' 'unsafe-inline'; "
            "connect-src 'self' https://*.supabase.co https://*.vercel.app; "
            "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
        )
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Sliding-window rate limiter backed by Redis (or in-memory FastCache fallback).
    Protects /api/auth/* with stricter limits and general /api/* endpoints.
    """

    async def dispatch(self, request: Request, call_next):
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)

        path = request.url.path
        if not path.startswith("/api") or path in ("/api/health", "/api/metrics"):
            return await call_next(request)

        client_ip = _get_client_ip(request)
        is_auth = path.startswith("/api/auth")
        limit = (
            settings.AUTH_RATE_LIMIT_PER_MINUTE
            if is_auth
            else settings.RATE_LIMIT_PER_MINUTE
        )
        bucket = "auth" if is_auth else "api"
        window_id = int(time.time() // 60)
        key = f"{bucket}:{client_ip}:{window_id}"

        count = fast_cache.incr_with_ttl(key, ttl_seconds=65)
        if count > limit:
            retry_after = 60 - int(time.time() % 60)
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Too many requests. Please slow down and try again shortly.",
                    "retry_after_seconds": retry_after,
                },
                headers={"Retry-After": str(retry_after)},
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - count))
        return response


class IdempotencyMiddleware(BaseHTTPMiddleware):
    """
    Enforces idempotency on mutating requests when an 'Idempotency-Key' header is supplied.
    Prevents duplicate submissions, registrations, or payments on network retries.
    """

    async def dispatch(self, request: Request, call_next):
        if request.method not in ("POST", "PUT", "PATCH"):
            return await call_next(request)

        idem_key = request.headers.get("Idempotency-Key") or request.headers.get("X-Idempotency-Key")
        if not idem_key or len(idem_key) > 128:
            return await call_next(request)

        # Scope key by method + path + caller token hash so keys don't collide across routes/users
        auth_sig = hashlib.sha256(
            (request.headers.get("authorization") or "anon").encode("utf-8")
        ).hexdigest()[:12]
        cache_key = f"idem:{request.method}:{request.url.path}:{auth_sig}:{idem_key}"

        cached = fast_cache.get(cache_key)
        if cached is not None:
            return Response(
                content=cached["body"],
                status_code=cached["status_code"],
                media_type=cached.get("media_type", "application/json"),
                headers={"X-Idempotency-Replayed": "true"},
            )

        response = await call_next(request)
        if 200 <= response.status_code < 300:
            body_chunks = []
            async for chunk in response.body_iterator:
                body_chunks.append(chunk)
            raw_body = b"".join(body_chunks)

            fast_cache.set(
                cache_key,
                {
                    "status_code": response.status_code,
                    "body": raw_body,
                    "media_type": response.media_type or "application/json",
                },
                ttl_seconds=86400,
            )

            headers = dict(response.headers)
            headers.pop("content-length", None)
            return Response(
                content=raw_body,
                status_code=response.status_code,
                media_type=response.media_type,
                headers=headers,
            )

        return response


class BrotliMiddleware:
    """
    ASGI middleware that compresses eligible responses with Brotli (br)
    when the client includes 'br' in Accept-Encoding.
    """

    def __init__(self, app: ASGIApp, minimum_size: int = 500, quality: int = 4):
        self.app = app
        self.minimum_size = minimum_size
        self.quality = quality

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        accept_encoding = headers.get(b"accept-encoding", b"").decode("latin-1").lower()
        if "br" not in accept_encoding:
            await self.app(scope, receive, send)
            return

        initial_message: Message = {}
        body_chunks = []
        started = False

        async def send_wrapper(message: Message):
            nonlocal initial_message, started
            if message["type"] == "http.response.start":
                initial_message = message
            elif message["type"] == "http.response.body":
                body_chunks.append(message.get("body", b""))
                more_body = message.get("more_body", False)
                if not more_body:
                    full_body = b"".join(body_chunks)
                    resp_headers = list(initial_message.get("headers", []))
                    header_dict = {k.lower(): v for k, v in resp_headers}
                    already_encoded = b"content-encoding" in header_dict
                    content_type = header_dict.get(b"content-type", b"").decode("latin-1").lower()
                    is_compressible = any(
                        t in content_type
                        for t in ("application/json", "text/", "application/javascript", "image/svg+xml")
                    )

                    if not already_encoded and is_compressible and len(full_body) >= self.minimum_size:
                        compressed = brotli.compress(full_body, quality=self.quality)
                        if len(compressed) < len(full_body):
                            new_headers = [
                                (k, v)
                                for k, v in resp_headers
                                if k.lower() not in (b"content-length", b"content-encoding")
                            ]
                            new_headers.append((b"content-encoding", b"br"))
                            new_headers.append((b"content-length", str(len(compressed)).encode("ascii")))
                            new_headers.append((b"vary", b"Accept-Encoding"))
                            initial_message["headers"] = new_headers
                            full_body = compressed

                    await send(initial_message)
                    await send({"type": "http.response.body", "body": full_body, "more_body": False})
                    started = True

        await self.app(scope, receive, send_wrapper)
