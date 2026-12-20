import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models import Notification, Shop, ShopCustomer, Transaction, TransactionAuditLog
from app.models.base import utcnow
from app.services.ledger_service import get_customer_balances_map
from app.utils.responses import APIError
from app.utils.serializers import decimal_to_str, serialize_transaction


def _create_customer_tx_notification(
    session: Session,
    customer: ShopCustomer,
    shop: Shop,
    tx: Transaction,
    notification_type: str,
    title: str,
    message: str,
) -> None:
    if customer.linked_user_id is None:
        return
    notification = Notification(
        recipient_user_id=customer.linked_user_id,
        shop_id=shop.id,
        transaction_id=tx.id,
        notification_type=notification_type,
        title=title,
        message=message,
        is_read=False,
    )
    session.add(notification)


def _snapshot_transaction(tx: Transaction) -> dict:
    return {
        "transaction_type": tx.transaction_type,
        "amount": decimal_to_str(tx.amount),
        "payment_method": tx.payment_method,
        "description": tx.description,
        "transaction_date": tx.transaction_date.isoformat(),
        "is_deleted": tx.is_deleted,
    }


def create_transaction(session: Session, shop_id: uuid.UUID, actor_user_id: uuid.UUID, data: dict) -> dict:
    # Acquire row lock on shop_customer to prevent concurrent status/ledger race conditions
    customer = session.execute(
        select(ShopCustomer)
        .options(joinedload(ShopCustomer.shop))
        .where(
            ShopCustomer.id == data["shop_customer_id"],
            ShopCustomer.shop_id == shop_id,
        )
        .with_for_update(of=ShopCustomer)
    ).scalar_one_or_none()

    if customer is None:
        raise APIError("Customer not found in your shop.", status_code=404, code="CUSTOMER_NOT_FOUND")

    if customer.status != "ACTIVE":
        raise APIError(
            "Cannot record new transactions for an inactive customer.",
            status_code=400,
            code="CUSTOMER_INACTIVE",
        )

    tx = Transaction(
        shop_customer_id=customer.id,
        transaction_type=data["transaction_type"],
        amount=data["amount"],
        payment_method=data["payment_method"],
        description=data["description"],
        transaction_date=data["transaction_date"],
        created_by=actor_user_id,
        is_deleted=False,
    )
    session.add(tx)
    session.flush()

    amount_str = decimal_to_str(tx.amount)
    if tx.transaction_type == "UDHAR":
        notif_type = "UDHAR_CREATED"
        title = f"New Udhar of ₹{amount_str} at {customer.shop.shop_name}"
        message = (
            f"Recorded Udhar of ₹{amount_str} on {tx.transaction_date.isoformat()}"
            + (f" ({tx.description})" if tx.description else "")
        )
    else:
        notif_type = "PAYMENT_RECORDED"
        title = f"Payment of ₹{amount_str} recorded at {customer.shop.shop_name}"
        message = (
            f"Recorded {tx.payment_method} payment of ₹{amount_str} on {tx.transaction_date.isoformat()}"
            + (f" ({tx.description})" if tx.description else "")
        )

    _create_customer_tx_notification(session, customer, customer.shop, tx, notif_type, title, message)
    session.flush()

    balances = get_customer_balances_map(session, [customer.id])[customer.id]
    return {
        "transaction": serialize_transaction(tx, include_customer=True),
        "balances": {k: decimal_to_str(v) for k, v in balances.items()},
    }


def list_shop_transactions(
    session: Session,
    shop_id: uuid.UUID,
    shop_customer_id: uuid.UUID | None = None,
    tx_type: str | None = None,
    include_deleted: bool = False,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[dict], dict]:
    stmt = (
        select(Transaction)
        .join(ShopCustomer, Transaction.shop_customer_id == ShopCustomer.id)
        .options(joinedload(Transaction.shop_customer), joinedload(Transaction.audit_logs))
        .where(ShopCustomer.shop_id == shop_id)
    )

    if shop_customer_id is not None:
        stmt = stmt.where(Transaction.shop_customer_id == shop_customer_id)
    if tx_type in ("UDHAR", "PAYMENT"):
        stmt = stmt.where(Transaction.transaction_type == tx_type)
    if not include_deleted:
        stmt = stmt.where(Transaction.is_deleted.is_(False))

    total = session.execute(select(func.count()).select_from(stmt.subquery())).scalar_one() or 0

    rows = (
        session.execute(
            stmt.order_by(Transaction.transaction_date.desc(), Transaction.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        )
        .unique()
        .scalars()
        .all()
    )

    items = [serialize_transaction(tx, include_customer=True, include_audit_logs=True) for tx in rows]
    meta = {"page": page, "limit": limit, "total": total, "total_pages": max(1, (total + limit - 1) // limit)}
    return items, meta


def get_shop_transaction_detail(session: Session, shop_id: uuid.UUID, transaction_id: uuid.UUID) -> dict:
    tx = (
        session.execute(
            select(Transaction)
            .join(ShopCustomer, Transaction.shop_customer_id == ShopCustomer.id)
            .options(
                joinedload(Transaction.shop_customer),
                joinedload(Transaction.audit_logs).joinedload(TransactionAuditLog.actor),
            )
            .where(Transaction.id == transaction_id, ShopCustomer.shop_id == shop_id)
        )
        .unique()
        .scalar_one_or_none()
    )
    if tx is None:
        raise APIError("Transaction not found.", status_code=404, code="TRANSACTION_NOT_FOUND")
    return serialize_transaction(tx, include_customer=True, include_audit_logs=True)


def edit_transaction(
    session: Session, shop_id: uuid.UUID, actor_user_id: uuid.UUID, transaction_id: uuid.UUID, data: dict
) -> dict:
    tx = session.execute(
        select(Transaction)
        .join(ShopCustomer, Transaction.shop_customer_id == ShopCustomer.id)
        .options(joinedload(Transaction.shop_customer).joinedload(ShopCustomer.shop))
        .where(Transaction.id == transaction_id, ShopCustomer.shop_id == shop_id)
        .with_for_update(of=Transaction)
    ).scalar_one_or_none()

    if tx is None:
        raise APIError("Transaction not found.", status_code=404, code="TRANSACTION_NOT_FOUND")
    if tx.is_deleted:
        raise APIError("Deleted transactions cannot be edited.", status_code=400, code="TRANSACTION_DELETED")

    # Lock parent customer row for concurrency safety
    session.execute(
        select(ShopCustomer.id).where(ShopCustomer.id == tx.shop_customer_id).with_for_update()
    ).scalar_one()

    old_values = _snapshot_transaction(tx)

    tx.transaction_type = data["transaction_type"]
    if "amount" in data:
        tx.amount = data["amount"]
    if "payment_method" in data:
        tx.payment_method = data["payment_method"]
    if "description" in data:
        tx.description = data["description"]
    if "transaction_date" in data:
        tx.transaction_date = data["transaction_date"]

    session.flush()
    new_values = _snapshot_transaction(tx)

    audit = TransactionAuditLog(
        transaction_id=tx.id,
        action="EDIT",
        old_values=old_values,
        new_values=new_values,
        reason=data["reason"],
        performed_by=actor_user_id,
    )
    session.add(audit)

    amount_str = decimal_to_str(tx.amount)
    customer = tx.shop_customer
    _create_customer_tx_notification(
        session,
        customer,
        customer.shop,
        tx,
        "TRANSACTION_EDITED",
        f"Transaction updated at {customer.shop.shop_name}",
        f"{tx.transaction_type} entry edited to ₹{amount_str} ({tx.transaction_date.isoformat()}). Reason: {data['reason']}",
    )
    session.flush()

    balances = get_customer_balances_map(session, [customer.id])[customer.id]
    return {
        "transaction": serialize_transaction(tx, include_customer=True, include_audit_logs=True),
        "balances": {k: decimal_to_str(v) for k, v in balances.items()},
    }


def soft_delete_transaction(
    session: Session, shop_id: uuid.UUID, actor_user_id: uuid.UUID, transaction_id: uuid.UUID, reason: str
) -> dict:
    tx = session.execute(
        select(Transaction)
        .join(ShopCustomer, Transaction.shop_customer_id == ShopCustomer.id)
        .options(joinedload(Transaction.shop_customer).joinedload(ShopCustomer.shop))
        .where(Transaction.id == transaction_id, ShopCustomer.shop_id == shop_id)
        .with_for_update(of=Transaction)
    ).scalar_one_or_none()

    if tx is None:
        raise APIError("Transaction not found.", status_code=404, code="TRANSACTION_NOT_FOUND")
    if tx.is_deleted:
        raise APIError("Transaction is already deleted.", status_code=400, code="ALREADY_DELETED")

    session.execute(
        select(ShopCustomer.id).where(ShopCustomer.id == tx.shop_customer_id).with_for_update()
    ).scalar_one()

    old_values = _snapshot_transaction(tx)
    tx.is_deleted = True
    tx.deleted_at = utcnow()
    session.flush()
    new_values = _snapshot_transaction(tx)

    audit = TransactionAuditLog(
        transaction_id=tx.id,
        action="DELETE",
        old_values=old_values,
        new_values=new_values,
        reason=reason,
        performed_by=actor_user_id,
    )
    session.add(audit)

    amount_str = decimal_to_str(tx.amount)
    customer = tx.shop_customer
    _create_customer_tx_notification(
        session,
        customer,
        customer.shop,
        tx,
        "TRANSACTION_DELETED",
        f"Transaction removed at {customer.shop.shop_name}",
        f"{tx.transaction_type} of ₹{amount_str} ({tx.transaction_date.isoformat()}) was removed. Reason: {reason}",
    )
    session.flush()

    balances = get_customer_balances_map(session, [customer.id])[customer.id]
    return {
        "transaction": serialize_transaction(tx, include_customer=True, include_audit_logs=True),
        "balances": {k: decimal_to_str(v) for k, v in balances.items()},
    }
