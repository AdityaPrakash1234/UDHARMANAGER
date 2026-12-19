from functools import wraps
import uuid

from flask import g, request
import jwt
from sqlalchemy import select

from app.config.database import get_db_session
from app.models import Shop, User
from app.utils.responses import APIError
from app.utils.security import decode_access_token


def _extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_token = request.cookies.get("access_token")
    if cookie_token:
        return cookie_token.strip()
    return None


def require_auth(roles: tuple[str, ...] | None = None):
    """Verify JWT, load user from DB, and enforce role-based authorization."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = _extract_token()
            if not token:
                raise APIError("Authentication required.", status_code=401, code="UNAUTHORIZED")

            try:
                payload = decode_access_token(token)
                user_id = uuid.UUID(str(payload.get("sub", "")))
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, ValueError):
                raise APIError("Invalid or expired session. Please sign in again.", status_code=401, code="INVALID_TOKEN")

            with get_db_session() as session:
                user = session.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
                if user is None or not user.is_active:
                    raise APIError("Account not found or inactive.", status_code=401, code="UNAUTHORIZED")

                if roles and user.role not in roles:
                    raise APIError("You do not have permission to perform this action.", status_code=403, code="FORBIDDEN")

                shop = None
                if user.role == "SHOPKEEPER":
                    shop = session.execute(select(Shop).where(Shop.owner_user_id == user.id)).scalar_one_or_none()
                    if shop is None:
                        raise APIError("Shop profile not found for this shopkeeper.", status_code=403, code="SHOP_NOT_FOUND")

                g.current_user_id = user.id
                g.current_user_role = user.role
                g.current_shop_id = shop.id if shop else None

            return fn(*args, **kwargs)

        return wrapper

    return decorator
