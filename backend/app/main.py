import os
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException
from .config import settings
from .cache import fast_cache
from .core.security import (
    SecurityHeadersMiddleware,
    RateLimitMiddleware,
    IdempotencyMiddleware,
    BrotliMiddleware,
)
from .core.observability import (
    ObservabilityMiddleware,
    latency_tracker,
    setup_opentelemetry,
)
from .core.resilience import storage_breaker, email_breaker, job_queue
from .database import engine, Base, ensure_schema_migrations
from .seed import seed_database
from .auth_deps import init_superadmin
from .routes import (
    events, 
    registrations, 
    checkin, 
    admin, 
    activities, 
    gallery,
    auth,
    student,
    superadmin,
    reels,
    attendance,
    working_committee_attendance,
    festival_schedule,
    contact,
    developer,
    google_sheets,
    media,
    upcoming_events,
)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Backend API for Acharya Kannada Vedike (AKV) and Nuditaranga 2026 Cultural Festival"
)

# OpenTelemetry instrumentation (non-blocking)
_otel_enabled = setup_opentelemetry(app)

# Global JSON Exception Handlers: Guarantee API always responds in valid JSON format
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail if isinstance(exc.detail, str) else str(exc.detail)}
    )

@app.exception_handler(Exception)
async def global_unhandled_exception_handler(request: Request, exc: Exception):
    print(f"[UNHANDLED EXCEPTION] {request.method} {request.url.path}: {exc!r}", flush=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

# Compression: Brotli (preferred when Accept-Encoding includes br) + GZip fallback
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(BrotliMiddleware, minimum_size=500, quality=4)

# Security, Rate Limiting, Idempotency & Observability
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(IdempotencyMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(ObservabilityMiddleware)

# CORS configuration
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://akv.acharyahabba.com",
]
if settings.FRONTEND_URL:
    clean_frontend = settings.FRONTEND_URL.rstrip("/")
    if clean_frontend and clean_frontend not in allowed_origins:
        allowed_origins.append(clean_frontend)

if settings.ALLOWED_ORIGINS:
    for origin in settings.ALLOWED_ORIGINS.split(","):
        o = origin.strip().rstrip("/")
        if o and o not in allowed_origins:
            allowed_origins.append(o)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https:\/\/(.*\.vercel\.app|(.*\.)?acharyahabba\.com)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-Request-ID", "X-Response-Time-Ms", "X-Idempotency-Replayed"],
)

# Startup routine
@app.on_event("startup")
def on_startup():
    # In serverless production (Vercel), persistent PostgreSQL schema is already provisioned.
    # Running blocking DDL migrations, table seeding, and bcrypt loops on cold start blocks HTTP requests
    # and exceeds Vercel's serverless invocation timeout (FUNCTION_INVOCATION_TIMEOUT).
    if os.environ.get("VERCEL"):
        return
    ensure_schema_migrations()
    seed_database()
    init_superadmin()

# Include routers
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(student.router, prefix=settings.API_PREFIX)
app.include_router(admin.router, prefix=settings.API_PREFIX)
app.include_router(superadmin.router, prefix=settings.API_PREFIX)
app.include_router(events.router, prefix=settings.API_PREFIX)
app.include_router(registrations.router, prefix=settings.API_PREFIX)
app.include_router(checkin.router, prefix=settings.API_PREFIX)
app.include_router(activities.router, prefix=settings.API_PREFIX)
app.include_router(gallery.router, prefix=settings.API_PREFIX)
app.include_router(reels.router, prefix=settings.API_PREFIX)
app.include_router(attendance.router, prefix=settings.API_PREFIX)
app.include_router(working_committee_attendance.router, prefix=settings.API_PREFIX)
app.include_router(festival_schedule.router, prefix=settings.API_PREFIX)
app.include_router(contact.router, prefix=settings.API_PREFIX)
app.include_router(developer.router, prefix=settings.API_PREFIX)
app.include_router(google_sheets.router, prefix=settings.API_PREFIX)
app.include_router(media.router, prefix=settings.API_PREFIX)
app.include_router(upcoming_events.router, prefix=settings.API_PREFIX)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "maintenance": settings.MAINTENANCE_MODE,
        "maintenance_until": settings.MAINTENANCE_UNTIL,
        "event_ended": settings.EVENT_ENDED,
        "event_ended_message_en": settings.EVENT_ENDED_MESSAGE_EN,
        "event_ended_message_kn": settings.EVENT_ENDED_MESSAGE_KN,
        "next_event_name": settings.NEXT_EVENT_NAME,
        "message": (
            settings.EVENT_ENDED_MESSAGE_EN
            if settings.EVENT_ENDED
            else ("Scheduled maintenance in progress" if settings.MAINTENANCE_MODE else "Operational")
        ),
        "app": settings.APP_NAME,
        "fest": settings.FEST_NAME,
        "version": settings.APP_VERSION,
        "otel_enabled": _otel_enabled,
        "cache": fast_cache.stats(),
    }

@app.get("/api/metrics")
def get_api_metrics():
    """Exposes p50/p95/p99 API latency metrics, cache stats, circuit breakers, and job queue stats."""
    return {
        "latency": latency_tracker.summary(),
        "cache": fast_cache.stats(),
        "circuit_breakers": {
            "supabase_storage": storage_breaker.status(),
            "email_relay": email_breaker.status(),
        },
        "job_queue": job_queue.stats(),
        "otel_enabled": _otel_enabled,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
