"""
Structured JSON Logging, p95 API Latency Monitoring, and OpenTelemetry Tracing.
"""

from collections import deque
import json
import logging
import math
import threading
import time
import uuid
from typing import Dict, List
from fastapi import FastAPI, Request
from starlette.middleware.base import BaseHTTPMiddleware
from ..config import settings

# Configure structured JSON logger
logger = logging.getLogger("akv.api")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(message)s"))
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


class LatencyTracker:
    """Thread-safe ring buffer tracking API latency percentiles (p50, p95, p99) and error rates."""

    def __init__(self, maxlen: int = 2000):
        self._samples: deque = deque(maxlen=maxlen)
        self._by_route: Dict[str, deque] = {}
        self._total_requests = 0
        self._total_errors = 0
        self._lock = threading.Lock()

    def record(self, route: str, latency_ms: float, status_code: int) -> None:
        with self._lock:
            self._total_requests += 1
            if status_code >= 500:
                self._total_errors += 1
            self._samples.append(latency_ms)
            if route not in self._by_route:
                self._by_route[route] = deque(maxlen=200)
            self._by_route[route].append(latency_ms)

    @staticmethod
    def _percentile(sorted_vals: List[float], pct: float) -> float:
        if not sorted_vals:
            return 0.0
        idx = max(0, min(len(sorted_vals) - 1, math.ceil((pct / 100.0) * len(sorted_vals)) - 1))
        return round(sorted_vals[idx], 2)

    def summary(self) -> dict:
        with self._lock:
            vals = sorted(self._samples)
            route_stats = {}
            for route, dq in list(self._by_route.items())[:25]:
                r_vals = sorted(dq)
                route_stats[route] = {
                    "count": len(r_vals),
                    "p50_ms": self._percentile(r_vals, 50),
                    "p95_ms": self._percentile(r_vals, 95),
                    "p99_ms": self._percentile(r_vals, 99),
                }
            return {
                "total_requests": self._total_requests,
                "total_5xx_errors": self._total_errors,
                "sample_size": len(vals),
                "p50_ms": self._percentile(vals, 50),
                "p95_ms": self._percentile(vals, 95),
                "p99_ms": self._percentile(vals, 99),
                "avg_ms": round(sum(vals) / len(vals), 2) if vals else 0.0,
                "max_ms": round(max(vals), 2) if vals else 0.0,
                "routes": route_stats,
            }


latency_tracker = LatencyTracker()


class ObservabilityMiddleware(BaseHTTPMiddleware):
    """Emits structured JSON request logs, tracks p95 latencies, and attaches X-Request-ID."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:16]
        start = time.perf_counter()
        status_code = 500
        try:
            response = await call_next(request)
            status_code = response.status_code
        except Exception as exc:
            latency_ms = round((time.perf_counter() - start) * 1000, 2)
            latency_tracker.record(request.url.path, latency_ms, 500)
            logger.error(
                json.dumps(
                    {
                        "event": "http_request_error",
                        "request_id": request_id,
                        "method": request.method,
                        "path": request.url.path,
                        "status_code": 500,
                        "latency_ms": latency_ms,
                        "error": str(exc),
                    }
                )
            )
            raise

        latency_ms = round((time.perf_counter() - start) * 1000, 2)
        latency_tracker.record(request.url.path, latency_ms, status_code)

        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time-Ms"] = str(latency_ms)

        logger.info(
            json.dumps(
                {
                    "event": "http_request",
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": status_code,
                    "latency_ms": latency_ms,
                }
            )
        )
        return response


def setup_opentelemetry(app: FastAPI) -> bool:
    """
    Configures non-blocking OpenTelemetry tracing on the FastAPI application.
    Never blocks startup or requests when no external collector is configured.
    """
    if not settings.OTEL_ENABLED:
        return False
    try:
        from opentelemetry import trace
        from opentelemetry.sdk.resources import Resource
        from opentelemetry.sdk.trace import TracerProvider
        from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

        resource = Resource.create(
            {
                "service.name": "akv-nuditaranga-api",
                "service.version": settings.APP_VERSION,
                "deployment.environment": settings.ENVIRONMENT,
            }
        )
        provider = TracerProvider(resource=resource)
        trace.set_tracer_provider(provider)
        FastAPIInstrumentor.instrument_app(app, tracer_provider=provider)
        return True
    except Exception:
        return False
