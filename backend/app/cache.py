"""
Hybrid Redis + In-Memory TTL Cache module for AKV Nuditaranga.
Uses Redis when REDIS_URL is configured and reachable, with seamless
thread-safe in-memory TTL fallback for local development or serverless cold starts.
"""

import pickle
import time
import threading
from typing import Any, Optional, Dict, Tuple
from .config import settings

try:
    import redis
except ImportError:
    redis = None


class FastCache:
    def __init__(self):
        self._cache: Dict[str, Tuple[Any, float]] = {}
        self._lock = threading.RLock()
        self._redis = None
        self._redis_checked = False
        self._key_prefix = "akv:cache:"

    def _get_redis(self):
        if self._redis_checked:
            return self._redis
        with self._lock:
            if self._redis_checked:
                return self._redis
            self._redis_checked = True
            if settings.REDIS_URL and redis is not None:
                try:
                    client = redis.Redis.from_url(
                        settings.REDIS_URL,
                        socket_connect_timeout=1.5,
                        socket_timeout=1.5,
                        decode_responses=False,
                    )
                    client.ping()
                    self._redis = client
                except Exception:
                    self._redis = None
            return self._redis

    def get(self, key: str) -> Optional[Any]:
        r = self._get_redis()
        if r is not None:
            try:
                raw = r.get(f"{self._key_prefix}{key}")
                if raw is not None:
                    return pickle.loads(raw)
            except Exception:
                pass

        with self._lock:
            entry = self._cache.get(key)
            if not entry:
                return None
            val, expiry = entry
            if time.time() > expiry:
                del self._cache[key]
                return None
            return val

    def set(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                r.setex(f"{self._key_prefix}{key}", ttl_seconds, pickle.dumps(value))
            except Exception:
                pass

        with self._lock:
            expiry = time.time() + ttl_seconds
            self._cache[key] = (value, expiry)

    def delete(self, key: str) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                r.delete(f"{self._key_prefix}{key}")
            except Exception:
                pass

        with self._lock:
            self._cache.pop(key, None)

    def delete_prefix(self, prefix: str) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                keys = list(r.scan_iter(match=f"{self._key_prefix}{prefix}*", count=100))
                if keys:
                    r.delete(*keys)
            except Exception:
                pass

        with self._lock:
            keys_to_delete = [k for k in self._cache if k.startswith(prefix)]
            for k in keys_to_delete:
                del self._cache[k]

    def clear(self) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                keys = list(r.scan_iter(match=f"{self._key_prefix}*", count=200))
                if keys:
                    r.delete(*keys)
            except Exception:
                pass

        with self._lock:
            self._cache.clear()

    def incr_with_ttl(self, key: str, ttl_seconds: int = 60) -> int:
        """Atomic counter for rate limiting (Redis INCR + EXPIRE or in-memory fallback)."""
        r = self._get_redis()
        if r is not None:
            try:
                full_key = f"akv:rl:{key}"
                pipe = r.pipeline()
                pipe.incr(full_key)
                pipe.expire(full_key, ttl_seconds, nx=True)
                count, _ = pipe.execute()
                return int(count)
            except Exception:
                pass

        with self._lock:
            now = time.time()
            entry = self._cache.get(f"rl:{key}")
            if not entry or now > entry[1]:
                self._cache[f"rl:{key}"] = (1, now + ttl_seconds)
                return 1
            count = int(entry[0]) + 1
            self._cache[f"rl:{key}"] = (count, entry[1])
            return count

    def stats(self) -> dict:
        with self._lock:
            now = time.time()
            valid_keys = [k for k, (_, exp) in self._cache.items() if exp > now]
            return {
                "backend": "redis+memory" if self._get_redis() is not None else "memory",
                "active_entries": len(valid_keys),
                "total_stored_entries": len(self._cache),
            }


# Global singleton cache instance
fast_cache = FastCache()
