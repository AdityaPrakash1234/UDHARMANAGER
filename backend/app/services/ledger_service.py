from decimal import Decimal
import uuid

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, joinedload

from app.models import LedgerLinkRequest, Notification, Shop, ShopCustomer, Transaction
from app.utils.responses import APIError
from app.utils.serializers import (
    decimal_to_str,
    serialize_shop,
    serialize_shop_customer,
    serialize_transaction,
)
from app.utils.validators import ist_today

ZERO = Decimal("0.00")


def compute_balances(total_udhar: Decimal, total_payments: Decimal) -> dict:
    udhar = Decimal(total_udhar or ZERO).quantize(Decimal("0.01"))
    payments = Decimal(total_payments or ZERO).quantize(Decimal("0.01"))
    net_balance = (udhar - payments).quantize(Decimal("0.01"))
    outstanding = max(net_balance, ZERO).quantize(Decimal("0.01"))
    advance = max(-net_balance, ZERO).quantize(Decimal("0.01"))
    return {
        "total_udhar": udhar,
        "total_payments": payments,
        "net_balance": net_balance,
        "outstanding": outstanding,
        "advance": advance,
    }


def get_customer_balances_map(session: Session, customer_ids: list[uuid.UUID]) -> dict[uuid.UUID, dict]:
    if not customer_ids:
        return {}

    udhar_expr = func.coalesce(
        func.sum(case((Transaction.transaction_type == "UDHAR", Transaction.amount), else_=0)),
        0,
    )
    payment_expr = func.coalesce(
        func.sum(case((Transaction.transaction_type == "PAYMENT", Transaction.amount), else_=0)),
        0,
    )

    rows = session.execute(
        select(
            Transaction.shop_customer_id,
            udhar_expr.label("total_udhar"),
            payment_expr.label("total_payments"),
        )
        .where(
            Transaction.shop_customer_id.in_(customer_ids),
            Transaction.is_deleted.is_(False),
        )
        .group_by(Transaction.shop_customer_id)
    ).all()

    result = {cid: compute_balances(ZERO, ZERO) for cid in customer_ids}
    for row in rows:
        result[row.shop_customer_id] = compute_balances(Decimal(row.total_udhar), Decimal(row.total_payments))
    return result


def get_shop_dashboard_summary(session: Session, shop_id: uuid.UUID, user_id: uuid.UUID) -> dict:
    shop = session.execute(select(Shop).where(Shop.id == shop_id)).scalar_one()
    customers = session.execute(
        select(ShopCustomer)
        .where(ShopCustomer.shop_id == shop_id)
        .order_by(ShopCustomer.customer_name.asc())
    ).scalars().all()

    customer_ids = [c.id for c in customers]
    balances_map = get_customer_balances_map(session, customer_ids)

    total_outstanding = ZERO
    total_advance = ZERO
    active_customers_count = 0
    pending_followups = []

    for customer in customers:
        bal = balances_map.get(customer.id, compute_balances(ZERO, ZERO))
        if customer.status == "ACTIVE":
            active_customers_count += 1
        total_outstanding += bal["outstanding"]
        total_advance += bal["advance"]
        if bal["outstanding"] > ZERO:
            pending_followups.append(
                {
                    "id": str(customer.id),
                    "customer_name": customer.customer_name,
                    "mobile_number": customer.mobile_number,
                    "status": customer.status,
                    "outstanding": decimal_to_str(bal["outstanding"]),
                    "total_udhar": decimal_to_str(bal["total_udhar"]),
                    "total_payments": decimal_to_str(bal["total_payments"]),
                }
            )

    pending_followups.sort(key=lambda item: Decimal(item["outstanding"]), reverse=True)

    today = ist_today()
    todays_udhar = ZERO
    todays_collection = ZERO

    if customer_ids:
        today_row = session.execute(
            select(
                func.coalesce(
                    func.sum(case((Transaction.transaction_type == "UDHAR", Transaction.amount), else_=0)),
                    0,
                ).label("udhar_sum"),
                func.coalesce(
                    func.sum(case((Transaction.transaction_type == "PAYMENT", Transaction.amount), else_=0)),
                    0,
                ).label("payment_sum"),
            ).where(
                Transaction.shop_customer_id.in_(customer_ids),
                Transaction.is_deleted.is_(False),
                Transaction.transaction_date == today,
            )
        ).one()
        todays_udhar = Decimal(today_row.udhar_sum).quantize(Decimal("0.01"))
        todays_collection = Decimal(today_row.payment_sum).quantize(Decimal("0.01"))

    recent_txs = []
    if customer_ids:
        tx_rows = (
            session.execute(
                select(Transaction)
                .options(joinedload(Transaction.shop_customer))
                .where(
                    Transaction.shop_customer_id.in_(customer_ids),
                    Transaction.is_deleted.is_(False),
                )
                .order_by(Transaction.transaction_date.desc(), Transaction.created_at.desc())
                .limit(10)
            )
            .scalars()
            .all()
        )
        recent_txs = [serialize_transaction(tx, include_customer=True) for tx in tx_rows]

    pending_link_requests_count = (
        session.execute(
            select(func.count(LedgerLinkRequest.id))
            .join(ShopCustomer, LedgerLinkRequest.shop_customer_id == ShopCustomer.id)
            .where(ShopCustomer.shop_id == shop_id, LedgerLinkRequest.status == "PENDING")
        ).scalar_one()
        or 0
    )

    unread_notifications_count = (
        session.execute(
            select(func.count(Notification.id)).where(
                Notification.recipient_user_id == user_id,
                Notification.is_read.is_(False),
            )
        ).scalar_one()
        or 0
    )

    return {
        "shop": serialize_shop(shop),
        "summary": {
            "total_outstanding": decimal_to_str(total_outstanding),
            "total_advance": decimal_to_str(total_advance),
            "total_customers": active_customers_count,
            "total_customer_records": len(customers),
            "todays_udhar": decimal_to_str(todays_udhar),
            "todays_collection": decimal_to_str(todays_collection),
            "today_date": today.isoformat(),
        },
        "recent_transactions": recent_txs,
        "pending_followups": pending_followups,
        "pending_link_requests_count": pending_link_requests_count,
        "unread_notifications_count": unread_notifications_count,
    }


def get_shop_customer_ledger(
    session: Session,
    shop_id: uuid.UUID,
    shop_customer_id: uuid.UUID,
    include_deleted: bool = False,
) -> dict:
    customer = session.execute(
        select(ShopCustomer).where(
            ShopCustomer.id == shop_customer_id,
            ShopCustomer.shop_id == shop_id,
        )
    ).scalar_one_or_none()
    if customer is None:
        raise APIError("Customer not found.", status_code=404, code="CUSTOMER_NOT_FOUND")

    balances = get_customer_balances_map(session, [customer.id])[customer.id]

    stmt = (
        select(Transaction)
        .options(joinedload(Transaction.audit_logs))
        .where(Transaction.shop_customer_id == customer.id)
    )
    if not include_deleted:
        stmt = stmt.where(Transaction.is_deleted.is_(False))
    stmt = stmt.order_by(Transaction.transaction_date.desc(), Transaction.created_at.desc())

    txs = session.execute(stmt).unique().scalars().all()

    return {
        "customer": serialize_shop_customer(customer, balances),
        "transactions": [serialize_transaction(tx, include_audit_logs=True) for tx in txs],
    }


def get_customer_linked_ledgers(session: Session, customer_user_id: uuid.UUID) -> dict:
    linked_profiles = (
        session.execute(
            select(ShopCustomer)
            .options(joinedload(ShopCustomer.shop))
            .where(ShopCustomer.linked_user_id == customer_user_id)
            .order_by(ShopCustomer.created_at.desc())
        )
        .scalars()
        .all()
    )

    profile_ids = [p.id for p in linked_profiles]
    balances_map = get_customer_balances_map(session, profile_ids)

    combined_outstanding = ZERO
    combined_advance = ZERO
    shop_cards = []

    for profile in linked_profiles:
        bal = balances_map.get(profile.id, compute_balances(ZERO, ZERO))
        combined_outstanding += bal["outstanding"]
        combined_advance += bal["advance"]
        shop_cards.append(
            {
                "shop_customer_id": str(profile.id),
                "shop_id": str(profile.shop.id),
                "shop_name": profile.shop.shop_name,
                "owner_name": profile.shop.owner_name,
                "shop_mobile_number": profile.shop.mobile_number,
                "shop_address": profile.shop.address,
                "customer_name": profile.customer_name,
                "status": profile.status,
                "total_udhar": decimal_to_str(bal["total_udhar"]),
                "total_payments": decimal_to_str(bal["total_payments"]),
                "net_balance": decimal_to_str(bal["net_balance"]),
                "outstanding": decimal_to_str(bal["outstanding"]),
                "advance": decimal_to_str(bal["advance"]),
            }
        )

    recent_activity = []
    if profile_ids:
        tx_rows = (
            session.execute(
                select(Transaction)
                .options(joinedload(Transaction.shop_customer).joinedload(ShopCustomer.shop))
                .where(
                    Transaction.shop_customer_id.in_(profile_ids),
                    Transaction.is_deleted.is_(False),
                )
                .order_by(Transaction.transaction_date.desc(), Transaction.created_at.desc())
                .limit(12)
            )
            .scalars()
            .all()
        )
        recent_activity = [serialize_transaction(tx, include_customer=True) for tx in tx_rows]

    unread_notifications_count = (
        session.execute(
            select(func.count(Notification.id)).where(
                Notification.recipient_user_id == customer_user_id,
                Notification.is_read.is_(False),
            )
        ).scalar_one()
        or 0
    )

    return {
        "summary": {
            "combined_outstanding": decimal_to_str(combined_outstanding),
            "combined_advance": decimal_to_str(combined_advance),
            "linked_shops_count": len(shop_cards),
        },
        "shops": shop_cards,
        "recent_activity": recent_activity,
        "unread_notifications_count": unread_notifications_count,
    }


def get_customer_single_linked_ledger(
    session: Session, customer_user_id: uuid.UUID, shop_customer_id: uuid.UUID
) -> dict:
    profile = session.execute(
        select(ShopCustomer)
        .options(joinedload(ShopCustomer.shop))
        .where(
            ShopCustomer.id == shop_customer_id,
            ShopCustomer.linked_user_id == customer_user_id,
        )
    ).scalar_one_or_none()

    if profile is None:
        raise APIError(
            "Ledger not found or not linked to your account.",
            status_code=404,
            code="LEDGER_NOT_FOUND",
        )

    bal = get_customer_balances_map(session, [profile.id])[profile.id]
    txs = (
        session.execute(
            select(Transaction)
            .where(
                Transaction.shop_customer_id == profile.id,
                Transaction.is_deleted.is_(False),
            )
            .order_by(Transaction.transaction_date.desc(), Transaction.created_at.desc())
        )
        .scalars()
        .all()
    )

    return {
        "ledger": {
            "shop_customer_id": str(profile.id),
            "shop_id": str(profile.shop.id),
            "shop_name": profile.shop.shop_name,
            "owner_name": profile.shop.owner_name,
            "shop_mobile_number": profile.shop.mobile_number,
            "shop_address": profile.shop.address,
            "customer_name": profile.customer_name,
            "status": profile.status,
            "total_udhar": decimal_to_str(bal["total_udhar"]),
            "total_payments": decimal_to_str(bal["total_payments"]),
            "net_balance": decimal_to_str(bal["net_balance"]),
            "outstanding": decimal_to_str(bal["outstanding"]),
            "advance": decimal_to_str(bal["advance"]),
        },
        "transactions": [serialize_transaction(tx) for tx in txs],
    }
