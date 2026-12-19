from app.utils.validators import (
    ValidationError,
    parse_decimal_amount,
    parse_transaction_date,
    parse_uuid,
    validate_optional_text,
    validate_required_text,
)


def parse_create_transaction(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    shop_customer_id = parse_uuid(payload.get("shop_customer_id"), "customer ID")
    tx_type = str(payload.get("transaction_type", "")).strip().upper()
    if tx_type not in ("UDHAR", "PAYMENT"):
        raise ValidationError("Transaction type must be UDHAR or PAYMENT.", "transaction_type")

    amount = parse_decimal_amount(payload.get("amount"), "amount")

    payment_method = payload.get("payment_method")
    if tx_type == "PAYMENT":
        method_norm = str(payment_method or "").strip().upper()
        if method_norm not in ("CASH", "UPI"):
            raise ValidationError("Payment method must be CASH or UPI.", "payment_method")
        payment_method = method_norm
    else:
        payment_method = None

    description = validate_optional_text(payload.get("description"), "Description", "description", max_len=500)
    transaction_date = parse_transaction_date(payload.get("transaction_date"), "transaction_date")

    return {
        "shop_customer_id": shop_customer_id,
        "transaction_type": tx_type,
        "amount": amount,
        "payment_method": payment_method,
        "description": description,
        "transaction_date": transaction_date,
    }


def parse_edit_transaction(payload: dict, current_type: str) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Invalid JSON request body.")
    reason = validate_required_text(payload.get("reason"), "Correction reason", "reason", min_len=3, max_len=500)

    tx_type = str(payload.get("transaction_type", current_type)).strip().upper()
    if tx_type not in ("UDHAR", "PAYMENT"):
        raise ValidationError("Transaction type must be UDHAR or PAYMENT.", "transaction_type")

    updates: dict = {"reason": reason, "transaction_type": tx_type}

    if "amount" in payload:
        updates["amount"] = parse_decimal_amount(payload.get("amount"), "amount")

    if tx_type == "PAYMENT":
        if "payment_method" in payload or tx_type != current_type:
            method_norm = str(payload.get("payment_method") or "").strip().upper()
            if method_norm not in ("CASH", "UPI"):
                raise ValidationError("Payment method must be CASH or UPI.", "payment_method")
            updates["payment_method"] = method_norm
    else:
        updates["payment_method"] = None

    if "description" in payload:
        updates["description"] = validate_optional_text(
            payload.get("description"), "Description", "description", max_len=500
        )

    if "transaction_date" in payload:
        updates["transaction_date"] = parse_transaction_date(payload.get("transaction_date"), "transaction_date")

    return updates


def parse_delete_transaction(payload: dict) -> str:
    if not isinstance(payload, dict):
        raise ValidationError("Correction reason is required.")
    return validate_required_text(payload.get("reason"), "Correction reason", "reason", min_len=3, max_len=500)
