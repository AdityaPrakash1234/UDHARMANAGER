from app.utils.validators import (
    ValidationError,
    normalize_mobile,
    validate_optional_text,
    validate_required_text,
)


def parse_create_customer(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    customer_name = validate_required_text(
        payload.get("customer_name"), "Customer Name", "customer_name", min_len=2, max_len=120
    )
    normalized_mobile = normalize_mobile(payload.get("mobile_number"), "mobile_number")
    raw_mobile = str(payload.get("mobile_number")).strip()
    address = validate_optional_text(payload.get("address"), "Address", "address", max_len=500)
    identification_details = validate_optional_text(
        payload.get("identification_details"), "Reference Details", "identification_details", max_len=255
    )
    return {
        "customer_name": customer_name,
        "mobile_number": raw_mobile,
        "normalized_mobile_number": normalized_mobile,
        "address": address,
        "identification_details": identification_details,
    }


def parse_update_customer(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    updates: dict = {}
    if "customer_name" in payload:
        updates["customer_name"] = validate_required_text(
            payload.get("customer_name"), "Customer Name", "customer_name", min_len=2, max_len=120
        )
    if "mobile_number" in payload:
        updates["normalized_mobile_number"] = normalize_mobile(payload.get("mobile_number"), "mobile_number")
        updates["mobile_number"] = str(payload.get("mobile_number")).strip()
    if "address" in payload:
        updates["address"] = validate_optional_text(payload.get("address"), "Address", "address", max_len=500)
    if "identification_details" in payload:
        updates["identification_details"] = validate_optional_text(
            payload.get("identification_details"), "Reference Details", "identification_details", max_len=255
        )
    if not updates:
        raise ValidationError("No valid fields provided to update.")
    return updates


def parse_customer_status(payload: dict) -> str:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    status = str(payload.get("status", "")).strip().upper()
    if status not in ("ACTIVE", "INACTIVE"):
        raise ValidationError("Status must be ACTIVE or INACTIVE.", "status")
    return status


def parse_shop_profile_update(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    updates: dict = {}
    if "shop_name" in payload:
        updates["shop_name"] = validate_required_text(
            payload.get("shop_name"), "Shop Name", "shop_name", min_len=2, max_len=150
        )
    if "owner_name" in payload:
        updates["owner_name"] = validate_required_text(
            payload.get("owner_name"), "Owner Name", "owner_name", min_len=2, max_len=120
        )
    if "mobile_number" in payload:
        updates["mobile_number"] = normalize_mobile(payload.get("mobile_number"), "mobile_number")
    if "address" in payload:
        updates["address"] = validate_required_text(
            payload.get("address"), "Shop Address", "address", min_len=4, max_len=500
        )
    if not updates:
        raise ValidationError("No valid fields provided to update.")
    return updates
