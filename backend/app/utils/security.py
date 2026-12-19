from collections import defaultdict, deque
from datetime import datetime, timezone
import threading
import time
import uuid

import bcrypt
import jwt

from app.config.settings import Settings


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: uuid.UUID, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + Settings.JWT_EXPIRES_DELTA).timestamp()),
        "jti": str(uuid.uuid4()),
    }
    return jwt.encode(payload, Settings.JWT_SECRET, algorithm=Settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, Settings.JWT_SECRET, algorithms=[Settings.JWT_ALGORITHM])


class LoginRateLimiter:
    """Thread-safe sliding-window login rate limiter keyed by IP + mobile/role."""

    def __init__(self):
        self._attempts: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self):
        with self._lock:
            self._attempts.clear()

    def check_and_record(self, key: str, max_attempts: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._attempts[key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= max_attempts:
                retry_after = max(1, int(q[0] + window_seconds - now))
                return False, retry_after
            q.append(now)
            return True, 0


login_rate_limiter = LoginRateLimiter()
