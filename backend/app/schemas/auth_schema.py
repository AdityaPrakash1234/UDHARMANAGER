from app.utils.validators import (
    ValidationError,
    normalize_mobile,
    validate_password,
    validate_required_text,
    validate_username,
)


def parse_customer_register(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    full_name = validate_required_text(payload.get("full_name"), "Full Name", "full_name", min_len=2, max_len=120)
    mobile_number = normalize_mobile(payload.get("mobile_number"), "mobile_number")
    password = validate_password(payload.get("password"), "password")
    confirm_password = payload.get("confirm_password")
    if password != confirm_password:
        raise ValidationError("Passwords do not match.", "confirm_password")
    if payload.get("accepted_terms") is not True:
        raise ValidationError("You must accept the Terms and Conditions.", "accepted_terms")
    return {
        "full_name": full_name,
        "mobile_number": mobile_number,
        "password": password,
    }


def parse_shopkeeper_register(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    owner_full_name = validate_required_text(
        payload.get("owner_full_name"), "Owner Full Name", "owner_full_name", min_len=2, max_len=120
    )
    username = validate_username(payload.get("username"))
    mobile_number = normalize_mobile(payload.get("mobile_number"), "mobile_number")
    shop_name = validate_required_text(payload.get("shop_name"), "Shop Name", "shop_name", min_len=2, max_len=150)
    shop_address = validate_required_text(
        payload.get("shop_address"), "Shop Address", "shop_address", min_len=4, max_len=500
    )
    password = validate_password(payload.get("password"), "password")
    confirm_password = payload.get("confirm_password")
    if password != confirm_password:
        raise ValidationError("Passwords do not match.", "confirm_password")
    if payload.get("accepted_terms") is not True:
        raise ValidationError("You must accept the Terms and Conditions.", "accepted_terms")
    return {
        "owner_full_name": owner_full_name,
        "username": username,
        "mobile_number": mobile_number,
        "shop_name": shop_name,
        "shop_address": shop_address,
        "password": password,
    }


def parse_login(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    mobile_number = normalize_mobile(payload.get("mobile_number"), "mobile_number")
    password = payload.get("password")
    if not password or not isinstance(password, str):
        raise ValidationError("Password is required.", "password")
    return {"mobile_number": mobile_number, "password": password}


def parse_change_password(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    current_password = payload.get("current_password")
    if not current_password or not isinstance(current_password, str):
        raise ValidationError("Current password is required.", "current_password")
    new_password = validate_password(payload.get("new_password"), "new_password")
    confirm_password = payload.get("confirm_password")
    if new_password != confirm_password:
        raise ValidationError("New passwords do not match.", "confirm_password")
    if current_password == new_password:
        raise ValidationError("New password must be different from current password.", "new_password")
    return {
        "current_password": current_password,
        "new_password": new_password,
    }
