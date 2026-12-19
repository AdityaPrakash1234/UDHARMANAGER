from decimal import Decimal

from app.utils.validators import to_ist_display, to_utc_iso


def decimal_to_str(value: Decimal | None) -> str:
    if value is None:
        return "0.00"
    return f"{Decimal(value).quantize(Decimal('0.01'))}"


def serialize_user(user, shop=None) -> dict:
    data = {
        "id": str(user.id),
        "full_name": user.full_name,
        "username": user.username,
        "mobile_number": user.mobile_number,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": to_utc_iso(user.created_at),
        "created_at_ist": to_ist_display(user.created_at),
    }
    if shop is not None:
        data["shop"] = serialize_shop(shop)
    return data


def serialize_shop(shop) -> dict:
    return {
        "id": str(shop.id),
        "owner_user_id": str(shop.owner_user_id),
        "shop_name": shop.shop_name,
        "owner_name": shop.owner_name,
        "mobile_number": shop.mobile_number,
        "address": shop.address,
        "created_at": to_utc_iso(shop.created_at),
        "created_at_ist": to_ist_display(shop.created_at),
    }


def serialize_shop_customer(customer, balances: dict | None = None) -> dict:
    data = {
        "id": str(customer.id),
        "shop_id": str(customer.shop_id),
        "linked_user_id": str(customer.linked_user_id) if customer.linked_user_id else None,
        "is_linked": customer.linked_user_id is not None,
        "customer_name": customer.customer_name,
        "mobile_number": customer.mobile_number,
        "normalized_mobile_number": customer.normalized_mobile_number,
        "address": customer.address,
        "identification_details": customer.identification_details,
        "status": customer.status,
        "created_at": to_utc_iso(customer.created_at),
        "created_at_ist": to_ist_display(customer.created_at),
        "updated_at": to_utc_iso(customer.updated_at),
        "updated_at_ist": to_ist_display(customer.updated_at),
    }
    if balances is not None:
        data.update(
            {
                "total_udhar": decimal_to_str(balances["total_udhar"]),
                "total_payments": decimal_to_str(balances["total_payments"]),
                "net_balance": decimal_to_str(balances["net_balance"]),
                "outstanding": decimal_to_str(balances["outstanding"]),
                "advance": decimal_to_str(balances["advance"]),
            }
        )
    return data


def serialize_audit_log(log) -> dict:
    return {
        "id": str(log.id),
        "transaction_id": str(log.transaction_id),
        "action": log.action,
        "old_values": log.old_values,
        "new_values": log.new_values,
        "reason": log.reason,
        "performed_by": str(log.performed_by),
        "performed_by_name": log.actor.full_name if getattr(log, "actor", None) else None,
        "created_at": to_utc_iso(log.created_at),
        "created_at_ist": to_ist_display(log.created_at),
    }


def serialize_transaction(tx, include_customer: bool = False, include_audit_logs: bool = False) -> dict:
    data = {
        "id": str(tx.id),
        "shop_customer_id": str(tx.shop_customer_id),
        "transaction_type": tx.transaction_type,
        "amount": decimal_to_str(tx.amount),
        "payment_method": tx.payment_method,
        "description": tx.description,
        "transaction_date": tx.transaction_date.isoformat(),
        "created_at": to_utc_iso(tx.created_at),
        "created_at_ist": to_ist_display(tx.created_at),
        "created_by": str(tx.created_by),
        "is_deleted": tx.is_deleted,
        "deleted_at": to_utc_iso(tx.deleted_at),
        "deleted_at_ist": to_ist_display(tx.deleted_at),
    }
    if include_customer and getattr(tx, "shop_customer", None) is not None:
        data["customer_name"] = tx.shop_customer.customer_name
        data["customer_mobile_number"] = tx.shop_customer.mobile_number
        data["customer_status"] = tx.shop_customer.status
        if getattr(tx.shop_customer, "shop", None) is not None:
            data["shop_id"] = str(tx.shop_customer.shop.id)
            data["shop_name"] = tx.shop_customer.shop.shop_name
    if include_audit_logs:
        data["audit_logs"] = [serialize_audit_log(log) for log in (tx.audit_logs or [])]
    return data


def serialize_notification(notification) -> dict:
    tx = getattr(notification, "transaction", None)
    shop = getattr(notification, "shop", None)
    return {
        "id": str(notification.id),
        "recipient_user_id": str(notification.recipient_user_id),
        "shop_id": str(notification.shop_id),
        "shop_name": shop.shop_name if shop else None,
        "transaction_id": str(notification.transaction_id) if notification.transaction_id else None,
        "transaction_type": tx.transaction_type if tx else None,
        "amount": decimal_to_str(tx.amount) if tx else None,
        "transaction_date": tx.transaction_date.isoformat() if tx else None,
        "notification_type": notification.notification_type,
        "title": notification.title,
        "message": notification.message,
        "event_description": notification.message,
        "is_read": notification.is_read,
        "created_at": to_utc_iso(notification.created_at),
        "created_at_ist": to_ist_display(notification.created_at),
    }


def serialize_link_request(req) -> dict:
    sc = getattr(req, "shop_customer", None)
    shop = getattr(sc, "shop", None) if sc else None
    cust_user = getattr(req, "customer_user", None)
    return {
        "id": str(req.id),
        "shop_customer_id": str(req.shop_customer_id),
        "customer_user_id": str(req.customer_user_id),
        "status": req.status,
        "requested_at": to_utc_iso(req.requested_at),
        "requested_at_ist": to_ist_display(req.requested_at),
        "reviewed_at": to_utc_iso(req.reviewed_at),
        "reviewed_at_ist": to_ist_display(req.reviewed_at),
        "shop_id": str(shop.id) if shop else None,
        "shop_name": shop.shop_name if shop else None,
        "shop_mobile_number": shop.mobile_number if shop else None,
        "shop_customer_name": sc.customer_name if sc else None,
        "shop_customer_mobile": sc.mobile_number if sc else None,
        "customer_account_name": cust_user.full_name if cust_user else None,
        "customer_account_mobile": cust_user.mobile_number if cust_user else None,
    }
