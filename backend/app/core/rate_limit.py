"""Small in-memory sliding-window rate limiter.

Fine for a single-process local app. A multi-process deployment would need a shared store.
"""

import time
from collections import defaultdict, deque
from threading import Lock


class RateLimiter:
    def __init__(self, max_attempts: int, window_seconds: int) -> None:
        self.max_attempts = max_attempts
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def _prune(self, key: str, now: float) -> deque[float]:
        hits = self._hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()
        return hits

    def is_blocked(self, key: str) -> bool:
        with self._lock:
            return len(self._prune(key, time.monotonic())) >= self.max_attempts

    def record(self, key: str) -> None:
        with self._lock:
            now = time.monotonic()
            self._prune(key, now).append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._hits.clear()


# 5 failed logins per email+IP in 5 minutes.
login_limiter = RateLimiter(max_attempts=5, window_seconds=300)

# 20 AI runs per user in 10 minutes (each one can occupy a server thread for a long time).
generation_limiter = RateLimiter(max_attempts=20, window_seconds=600)

# 30 exports per user in 10 minutes (each builds a ZIP in memory).
export_limiter = RateLimiter(max_attempts=30, window_seconds=600)

# 30 sign-ups per IP per hour: stops scripted account spam without bothering real people.
register_limiter = RateLimiter(max_attempts=30, window_seconds=3600)
