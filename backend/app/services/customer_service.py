import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Shop, ShopCustomer
from app.services.ledger_service import compute_balances, get_customer_balances_map
from app.utils.responses import APIError
from app.utils.serializers import serialize_shop, serialize_shop_customer


def create_shop_customer(session: Session, shop_id: uuid.UUID, data: dict) -> dict:
    existing_active = session.execute(
        select(ShopCustomer).where(
            ShopCustomer.shop_id == shop_id,
            ShopCustomer.normalized_mobile_number == data["normalized_mobile_number"],
            ShopCustomer.status == "ACTIVE",
        )
    ).scalar_one_or_none()
    if existing_active is not None:
        raise APIError(
            "An active customer with this mobile number already exists in your shop.",
            status_code=409,
            code="DUPLICATE_ACTIVE_CUSTOMER",
        )

    customer = ShopCustomer(
        shop_id=shop_id,
        customer_name=data["customer_name"],
        mobile_number=data["mobile_number"],
        normalized_mobile_number=data["normalized_mobile_number"],
        address=data["address"],
        identification_details=data["identification_details"],
        status="ACTIVE",
    )
    session.add(customer)
    session.flush()
    return serialize_shop_customer(customer, compute_balances(0, 0))


def list_shop_customers(
    session: Session,
    shop_id: uuid.UUID,
    search: str | None = None,
    status_filter: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[dict], dict]:
    stmt = select(ShopCustomer).where(ShopCustomer.shop_id == shop_id)

    if status_filter in ("ACTIVE", "INACTIVE"):
        stmt = stmt.where(ShopCustomer.status == status_filter)

    if search and search.strip():
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                ShopCustomer.customer_name.ilike(term),
                ShopCustomer.mobile_number.ilike(term),
                ShopCustomer.normalized_mobile_number.ilike(term),
            )
        )

    total = session.execute(select(func.count()).select_from(stmt.subquery())).scalar_one() or 0

    rows = (
        session.execute(
            stmt.order_by(ShopCustomer.status.asc(), ShopCustomer.customer_name.asc())
            .offset((page - 1) * limit)
            .limit(limit)
        )
        .scalars()
        .all()
    )

    balances_map = get_customer_balances_map(session, [c.id for c in rows])
    items = [serialize_shop_customer(c, balances_map[c.id]) for c in rows]
    meta = {"page": page, "limit": limit, "total": total, "total_pages": max(1, (total + limit - 1) // limit)}
    return items, meta


def get_shop_customer_detail(session: Session, shop_id: uuid.UUID, customer_id: uuid.UUID) -> dict:
    customer = session.execute(
        select(ShopCustomer).where(ShopCustomer.id == customer_id, ShopCustomer.shop_id == shop_id)
    ).scalar_one_or_none()
    if customer is None:
        raise APIError("Customer not found.", status_code=404, code="CUSTOMER_NOT_FOUND")
    bal = get_customer_balances_map(session, [customer.id])[customer.id]
    return serialize_shop_customer(customer, bal)


def update_shop_customer(session: Session, shop_id: uuid.UUID, customer_id: uuid.UUID, updates: dict) -> dict:
    customer = session.execute(
        select(ShopCustomer)
        .where(ShopCustomer.id == customer_id, ShopCustomer.shop_id == shop_id)
        .with_for_update()
    ).scalar_one_or_none()
    if customer is None:
        raise APIError("Customer not found.", status_code=404, code="CUSTOMER_NOT_FOUND")

    new_norm_mobile = updates.get("normalized_mobile_number", customer.normalized_mobile_number)
    if customer.status == "ACTIVE" and new_norm_mobile != customer.normalized_mobile_number:
        duplicate = session.execute(
            select(ShopCustomer).where(
                ShopCustomer.shop_id == shop_id,
                ShopCustomer.normalized_mobile_number == new_norm_mobile,
                ShopCustomer.status == "ACTIVE",
                ShopCustomer.id != customer.id,
            )
        ).scalar_one_or_none()
        if duplicate is not None:
            raise APIError(
                "Another active customer with this mobile number already exists in your shop.",
                status_code=409,
                code="DUPLICATE_ACTIVE_CUSTOMER",
            )

    for key, val in updates.items():
        setattr(customer, key, val)
    session.flush()

    bal = get_customer_balances_map(session, [customer.id])[customer.id]
    return serialize_shop_customer(customer, bal)


def update_shop_customer_status(session: Session, shop_id: uuid.UUID, customer_id: uuid.UUID, status: str) -> dict:
    customer = session.execute(
        select(ShopCustomer)
        .where(ShopCustomer.id == customer_id, ShopCustomer.shop_id == shop_id)
        .with_for_update()
    ).scalar_one_or_none()
    if customer is None:
        raise APIError("Customer not found.", status_code=404, code="CUSTOMER_NOT_FOUND")

    if status == "ACTIVE" and customer.status != "ACTIVE":
        duplicate = session.execute(
            select(ShopCustomer).where(
                ShopCustomer.shop_id == shop_id,
                ShopCustomer.normalized_mobile_number == customer.normalized_mobile_number,
                ShopCustomer.status == "ACTIVE",
                ShopCustomer.id != customer.id,
            )
        ).scalar_one_or_none()
        if duplicate is not None:
            raise APIError(
                "An active customer with this mobile number already exists in your shop.",
                status_code=409,
                code="DUPLICATE_ACTIVE_CUSTOMER",
            )

    customer.status = status
    session.flush()
    bal = get_customer_balances_map(session, [customer.id])[customer.id]
    return serialize_shop_customer(customer, bal)


def get_shop_profile(session: Session, shop_id: uuid.UUID) -> dict:
    shop = session.execute(select(Shop).where(Shop.id == shop_id)).scalar_one_or_none()
    if shop is None:
        raise APIError("Shop not found.", status_code=404, code="SHOP_NOT_FOUND")
    return serialize_shop(shop)


def update_shop_profile(session: Session, shop_id: uuid.UUID, updates: dict) -> dict:
    shop = session.execute(select(Shop).where(Shop.id == shop_id).with_for_update()).scalar_one_or_none()
    if shop is None:
        raise APIError("Shop not found.", status_code=404, code="SHOP_NOT_FOUND")
    for key, val in updates.items():
        setattr(shop, key, val)
    session.flush()
    return serialize_shop(shop)
