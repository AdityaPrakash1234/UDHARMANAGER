import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models import LedgerLinkRequest, Notification, ShopCustomer, User
from app.models.base import utcnow
from app.utils.responses import APIError
from app.utils.serializers import serialize_link_request
from app.utils.validators import normalize_mobile


def request_ledger_link(session: Session, customer_user_id: uuid.UUID, requested_mobile: str | None = None) -> dict:
    user = session.execute(select(User).where(User.id == customer_user_id)).scalar_one_or_none()
    if user is None:
        raise APIError("Customer account not found.", status_code=404, code="USER_NOT_FOUND")

    if requested_mobile:
        norm_requested = normalize_mobile(requested_mobile, "mobile_number")
        if norm_requested != user.mobile_number:
            raise APIError(
                "You can only request access to ledgers matching your registered mobile number.",
                status_code=403,
                code="MOBILE_MISMATCH",
            )

    matching_records = (
        session.execute(
            select(ShopCustomer)
            .options(joinedload(ShopCustomer.shop))
            .where(
                ShopCustomer.normalized_mobile_number == user.mobile_number,
                ShopCustomer.linked_user_id.is_(None),
            )
        )
        .scalars()
        .all()
    )

    if not matching_records:
        return {"created_count": 0, "requests": list_customer_link_requests(session, customer_user_id)}

    created = 0
    for sc in matching_records:
        existing_pending = session.execute(
            select(LedgerLinkRequest).where(
                LedgerLinkRequest.shop_customer_id == sc.id,
                LedgerLinkRequest.customer_user_id == user.id,
                LedgerLinkRequest.status == "PENDING",
            )
        ).scalar_one_or_none()
        if existing_pending is not None:
            continue

        req = LedgerLinkRequest(
            shop_customer_id=sc.id,
            customer_user_id=user.id,
            status="PENDING",
        )
        session.add(req)
        session.flush()

        # Notify the shopkeeper of the incoming link request
        notif = Notification(
            recipient_user_id=sc.shop.owner_user_id,
            shop_id=sc.shop.id,
            transaction_id=None,
            notification_type="LINK_REQUEST_CREATED",
            title=f"Ledger link request from {user.full_name}",
            message=f"{user.full_name} ({user.mobile_number}) requested access to ledger '{sc.customer_name}'.",
            is_read=False,
        )
        session.add(notif)
        created += 1

    session.flush()
    return {"created_count": created, "requests": list_customer_link_requests(session, customer_user_id)}


def list_customer_link_requests(session: Session, customer_user_id: uuid.UUID) -> list[dict]:
    reqs = (
        session.execute(
            select(LedgerLinkRequest)
            .options(
                joinedload(LedgerLinkRequest.shop_customer).joinedload(ShopCustomer.shop),
                joinedload(LedgerLinkRequest.customer_user),
            )
            .where(LedgerLinkRequest.customer_user_id == customer_user_id)
            .order_by(LedgerLinkRequest.requested_at.desc())
        )
        .scalars()
        .all()
    )
    return [serialize_link_request(r) for r in reqs]


def list_shop_link_requests(session: Session, shop_id: uuid.UUID, status_filter: str | None = None) -> list[dict]:
    stmt = (
        select(LedgerLinkRequest)
        .join(ShopCustomer, LedgerLinkRequest.shop_customer_id == ShopCustomer.id)
        .options(
            joinedload(LedgerLinkRequest.shop_customer).joinedload(ShopCustomer.shop),
            joinedload(LedgerLinkRequest.customer_user),
        )
        .where(ShopCustomer.shop_id == shop_id)
    )
    if status_filter in ("PENDING", "APPROVED", "REJECTED"):
        stmt = stmt.where(LedgerLinkRequest.status == status_filter)
    stmt = stmt.order_by(LedgerLinkRequest.requested_at.desc())

    reqs = session.execute(stmt).scalars().all()
    return [serialize_link_request(r) for r in reqs]


def review_link_request(
    session: Session, shop_id: uuid.UUID, reviewer_user_id: uuid.UUID, request_id: uuid.UUID, action: str
) -> dict:
    action_upper = str(action or "").strip().upper()
    if action_upper not in ("APPROVE", "REJECT"):
        raise APIError("Action must be APPROVE or REJECT.", status_code=400, code="INVALID_ACTION")

    link_req = session.execute(
        select(LedgerLinkRequest)
        .join(ShopCustomer, LedgerLinkRequest.shop_customer_id == ShopCustomer.id)
        .options(
            joinedload(LedgerLinkRequest.shop_customer).joinedload(ShopCustomer.shop),
            joinedload(LedgerLinkRequest.customer_user),
        )
        .where(LedgerLinkRequest.id == request_id, ShopCustomer.shop_id == shop_id)
.with_for_update(of=LedgerLinkRequest)
).scalar_one_or_none()

    if link_req is None:
        raise APIError("Link request not found.", status_code=404, code="LINK_REQUEST_NOT_FOUND")
    if link_req.status != "PENDING":
        raise APIError("This link request has already been reviewed.", status_code=400, code="ALREADY_REVIEWED")

    sc = link_req.shop_customer
    shop = sc.shop

    if action_upper == "APPROVE":
        if sc.linked_user_id is not None and sc.linked_user_id != link_req.customer_user_id:
            raise APIError(
                "This customer profile is already linked to another user account.",
                status_code=409,
                code="ALREADY_LINKED",
            )
        # Ensure this customer_user_id isn't already linked to another profile in this same shop
        existing_in_shop = session.execute(
            select(ShopCustomer).where(
                ShopCustomer.shop_id == shop_id,
                ShopCustomer.linked_user_id == link_req.customer_user_id,
                ShopCustomer.id != sc.id,
            )
        ).scalar_one_or_none()
        if existing_in_shop is not None:
            raise APIError(
                "This customer account is already linked to another profile in your shop.",
                status_code=409,
                code="ALREADY_LINKED_IN_SHOP",
            )

        sc.linked_user_id = link_req.customer_user_id
        link_req.status = "APPROVED"
        notif_type = "LINK_REQUEST_APPROVED"
        title = f"Ledger linked to {shop.shop_name}"
        message = f"{shop.shop_name} approved your request. You can now view your ledger."
    else:
        link_req.status = "REJECTED"
        notif_type = "LINK_REQUEST_REJECTED"
        title = f"Link request declined by {shop.shop_name}"
        message = f"{shop.shop_name} declined your ledger linking request."

    link_req.reviewed_at = utcnow()
    link_req.reviewed_by = reviewer_user_id

    notif = Notification(
        recipient_user_id=link_req.customer_user_id,
        shop_id=shop.id,
        transaction_id=None,
        notification_type=notif_type,
        title=title,
        message=message,
        is_read=False,
    )
    session.add(notif)
    session.flush()
    return serialize_link_request(link_req)
