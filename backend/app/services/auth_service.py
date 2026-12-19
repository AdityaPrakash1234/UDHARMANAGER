import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config.settings import Settings
from app.models import Shop, User
from app.utils.responses import APIError
from app.utils.security import (
    create_access_token,
    hash_password,
    login_rate_limiter,
    verify_password,
)
from app.utils.serializers import serialize_user


def register_customer(session: Session, data: dict) -> dict:
    existing = session.execute(
        select(User).where(User.mobile_number == data["mobile_number"], User.role == "CUSTOMER")
    ).scalar_one_or_none()
    if existing is not None:
        raise APIError(
            "A customer account with this mobile number already exists.",
            status_code=409,
            code="DUPLICATE_MOBILE",
        )

    user = User(
        full_name=data["full_name"],
        username=None,
        mobile_number=data["mobile_number"],
        password_hash=hash_password(data["password"]),
        role="CUSTOMER",
        is_active=True,
    )
    session.add(user)
    session.flush()

    token = create_access_token(user.id, user.role)
    return {"token": token, "user": serialize_user(user)}


def register_shopkeeper(session: Session, data: dict) -> dict:
    existing_mobile = session.execute(
        select(User).where(User.mobile_number == data["mobile_number"], User.role == "SHOPKEEPER")
    ).scalar_one_or_none()
    if existing_mobile is not None:
        raise APIError(
            "A shopkeeper account with this mobile number already exists.",
            status_code=409,
            code="DUPLICATE_MOBILE",
        )

    existing_username = session.execute(
        select(User).where(User.username == data["username"])
    ).scalar_one_or_none()
    if existing_username is not None:
        raise APIError(
            "This username is already taken.",
            status_code=409,
            code="DUPLICATE_USERNAME",
        )

    user = User(
        full_name=data["owner_full_name"],
        username=data["username"],
        mobile_number=data["mobile_number"],
        password_hash=hash_password(data["password"]),
        role="SHOPKEEPER",
        is_active=True,
    )
    session.add(user)
    session.flush()

    shop = Shop(
        owner_user_id=user.id,
        shop_name=data["shop_name"],
        owner_name=data["owner_full_name"],
        mobile_number=data["mobile_number"],
        address=data["shop_address"],
    )
    session.add(shop)
    session.flush()

    token = create_access_token(user.id, user.role)
    return {"token": token, "user": serialize_user(user, shop=shop)}


def login_user(session: Session, data: dict, expected_role: str, client_ip: str) -> dict:
    rate_key = f"{expected_role}:{client_ip}:{data['mobile_number']}"
    allowed, retry_after = login_rate_limiter.check_and_record(
        rate_key,
        Settings.LOGIN_RATE_LIMIT_MAX_ATTEMPTS,
        Settings.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    )
    if not allowed:
        raise APIError(
            f"Too many login attempts. Please wait {retry_after} seconds and try again.",
            status_code=429,
            code="RATE_LIMITED",
        )

    user = session.execute(
        select(User).where(User.mobile_number == data["mobile_number"], User.role == expected_role)
    ).scalar_one_or_none()

    if user is None or not verify_password(data["password"], user.password_hash):
        raise APIError("Invalid mobile number or password.", status_code=401, code="INVALID_CREDENTIALS")

    if not user.is_active:
        raise APIError("This account is currently inactive.", status_code=403, code="ACCOUNT_INACTIVE")

    shop = None
    if expected_role == "SHOPKEEPER":
        shop = session.execute(select(Shop).where(Shop.owner_user_id == user.id)).scalar_one_or_none()

    token = create_access_token(user.id, user.role)
    return {"token": token, "user": serialize_user(user, shop=shop)}


def get_current_user_profile(session: Session, user_id: uuid.UUID) -> dict:
    user = session.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if user is None:
        raise APIError("User not found.", status_code=404, code="NOT_FOUND")
    shop = None
    if user.role == "SHOPKEEPER":
        shop = session.execute(select(Shop).where(Shop.owner_user_id == user.id)).scalar_one_or_none()
    return serialize_user(user, shop=shop)


def change_user_password(session: Session, user_id: uuid.UUID, data: dict) -> None:
    user = session.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if user is None:
        raise APIError("User not found.", status_code=404, code="NOT_FOUND")

    if not verify_password(data["current_password"], user.password_hash):
        raise APIError("Current password is incorrect.", status_code=400, code="INVALID_CURRENT_PASSWORD")

    user.password_hash = hash_password(data["new_password"])
    session.flush()
