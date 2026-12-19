from flask import Blueprint, g, request

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.services.notification_service import (
    list_notifications,
    mark_all_notifications_read,
    mark_notification_read,
)
from app.utils.responses import success_response
from app.utils.validators import parse_pagination, parse_uuid

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@require_auth()
def get_notifications():
    page, limit = parse_pagination(request.args)
    with get_db_session() as session:
        items, meta = list_notifications(session, g.current_user_id, page=page, limit=limit)
    return success_response({"notifications": items}, meta=meta)


@notifications_bp.patch("/<notification_id>/read")
@require_auth()
def read_one(notification_id: str):
    notif_uuid = parse_uuid(notification_id, "notification ID")
    with get_db_session() as session:
        updated = mark_notification_read(session, g.current_user_id, notif_uuid)
    return success_response({"notification": updated})


@notifications_bp.patch("/read-all")
@require_auth()
def read_all():
    with get_db_session() as session:
        count = mark_all_notifications_read(session, g.current_user_id)
    return success_response({"marked_count": count}, message="All notifications marked as read.")
