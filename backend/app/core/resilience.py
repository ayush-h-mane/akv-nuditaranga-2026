"""
Resilience utilities: Circuit Breaker for external services and Background Job Queue.
"""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
import threading
import time
import uuid
from typing import Any, Callable, Dict


class CircuitBreakerOpenError(RuntimeError):
    """Raised when a circuit breaker is OPEN and fast-failing."""


class CircuitBreaker:
    """
    Three-state circuit breaker (CLOSED -> OPEN -> HALF_OPEN) to prevent
    cascading failures when an external dependency (Supabase, SMTP, Sheets) degrades.
    """

    def __init__(self, name: str, failure_threshold: int = 5, recovery_timeout: int = 30):
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self._state = "CLOSED"
        self._failures = 0
        self._opened_at = 0.0
        self._lock = threading.Lock()

    @property
    def state(self) -> str:
        with self._lock:
            if self._state == "OPEN" and (time.time() - self._opened_at) >= self.recovery_timeout:
                self._state = "HALF_OPEN"
            return self._state

    def allow_request(self) -> bool:
        current = self.state
        return current in ("CLOSED", "HALF_OPEN")

    def record_success(self) -> None:
        with self._lock:
            self._failures = 0
            self._state = "CLOSED"

    def record_failure(self) -> None:
        with self._lock:
            self._failures += 1
            if self._failures >= self.failure_threshold or self._state == "HALF_OPEN":
                self._state = "OPEN"
                self._opened_at = time.time()

    def call(self, fn: Callable, *args, **kwargs) -> Any:
        if not self.allow_request():
            raise CircuitBreakerOpenError(f"Circuit breaker '{self.name}' is OPEN")
        try:
            result = fn(*args, **kwargs)
            self.record_success()
            return result
        except Exception:
            self.record_failure()
            raise

    def status(self) -> dict:
        return {
            "name": self.name,
            "state": self.state,
            "failures": self._failures,
            "failure_threshold": self.failure_threshold,
            "recovery_timeout_seconds": self.recovery_timeout,
        }


# Shared circuit breakers for external integrations
storage_breaker = CircuitBreaker("supabase_storage", failure_threshold=4, recovery_timeout=30)
email_breaker = CircuitBreaker("email_relay", failure_threshold=5, recovery_timeout=60)


@dataclass
class JobRecord:
    job_id: str
    name: str
    status: str = "pending"
    created_at: float = field(default_factory=time.time)
    finished_at: float = 0.0
    error: str = ""


class BackgroundJobQueue:
    """
    Lightweight thread-pool job queue for offloading heavy work (image processing,
    email notifications, exports) so HTTP requests return immediately.
    """

    def __init__(self, max_workers: int = 4):
        self._executor = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="akv-job")
        self._jobs: Dict[str, JobRecord] = {}
        self._lock = threading.Lock()

    def enqueue(self, name: str, fn: Callable, *args, **kwargs) -> str:
        job_id = uuid.uuid4().hex[:12]
        rec = JobRecord(job_id=job_id, name=name, status="pending")
        with self._lock:
            # Keep bounded history of last 500 jobs
            if len(self._jobs) > 500:
                oldest = sorted(self._jobs.values(), key=lambda j: j.created_at)[:100]
                for old in oldest:
                    self._jobs.pop(old.job_id, None)
            self._jobs[job_id] = rec

        def _runner():
            rec.status = "running"
            try:
                fn(*args, **kwargs)
                rec.status = "completed"
            except Exception as exc:
                rec.status = "failed"
                rec.error = str(exc)
            finally:
                rec.finished_at = time.time()

        self._executor.submit(_runner)
        return job_id

    def get_job(self, job_id: str) -> dict:
        with self._lock:
            rec = self._jobs.get(job_id)
            if not rec:
                return {"job_id": job_id, "status": "not_found"}
            return {
                "job_id": rec.job_id,
                "name": rec.name,
                "status": rec.status,
                "error": rec.error or None,
            }

    def stats(self) -> dict:
        with self._lock:
            counts = {"pending": 0, "running": 0, "completed": 0, "failed": 0}
            for rec in self._jobs.values():
                counts[rec.status] = counts.get(rec.status, 0) + 1
            return counts


job_queue = BackgroundJobQueue()
