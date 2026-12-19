import uuid

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Notification
from app.utils.responses import APIError
from app.utils.serializers import serialize_notification


def list_notifications(
    session: Session, user_id: uuid.UUID, page: int = 1, limit: int = 20
) -> tuple[list[dict], dict]:
    base_stmt = select(Notification).where(Notification.recipient_user_id == user_id)
    total = session.execute(select(func.count()).select_from(base_stmt.subquery())).scalar_one() or 0
    unread_count = (
        session.execute(
            select(func.count(Notification.id)).where(
                Notification.recipient_user_id == user_id,
                Notification.is_read.is_(False),
            )
        ).scalar_one()
        or 0
    )

    rows = (
        session.execute(
            base_stmt.options(joinedload(Notification.shop), joinedload(Notification.transaction))
            .order_by(Notification.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        )
        .scalars()
        .all()
    )

    items = [serialize_notification(n) for n in rows]
    meta = {
        "page": page,
        "limit": limit,
        "total": total,
        "unread_count": unread_count,
        "total_pages": max(1, (total + limit - 1) // limit),
    }
    return items, meta


def mark_notification_read(session: Session, user_id: uuid.UUID, notification_id: uuid.UUID) -> dict:
    notif = session.execute(
        select(Notification)
        .options(joinedload(Notification.shop), joinedload(Notification.transaction))
        .where(Notification.id == notification_id, Notification.recipient_user_id == user_id)
    ).scalar_one_or_none()

    if notif is None:
        raise APIError("Notification not found.", status_code=404, code="NOTIFICATION_NOT_FOUND")

    notif.is_read = True
    session.flush()
    return serialize_notification(notif)


def mark_all_notifications_read(session: Session, user_id: uuid.UUID) -> int:
    res = session.execute(
        update(Notification)
        .where(Notification.recipient_user_id == user_id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    session.flush()
    return res.rowcount or 0
