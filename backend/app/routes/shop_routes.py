from flask import Blueprint, g, request

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.schemas.customer_schema import parse_shop_profile_update
from app.services.customer_service import get_shop_profile, update_shop_profile
from app.services.ledger_service import get_shop_dashboard_summary
from app.services.link_request_service import list_shop_link_requests, review_link_request
from app.utils.responses import success_response
from app.utils.validators import parse_uuid

shop_bp = Blueprint("shop", __name__, url_prefix="/api/shop")


@shop_bp.get("/dashboard")
@require_auth(roles=("SHOPKEEPER",))
def dashboard():
    with get_db_session() as session:
        data = get_shop_dashboard_summary(session, g.current_shop_id, g.current_user_id)
    return success_response(data)


@shop_bp.get("/profile")
@require_auth(roles=("SHOPKEEPER",))
def get_profile():
    with get_db_session() as session:
        shop = get_shop_profile(session, g.current_shop_id)
    return success_response({"shop": shop})


@shop_bp.patch("/profile")
@require_auth(roles=("SHOPKEEPER",))
def patch_profile():
    updates = parse_shop_profile_update(request.get_json(silent=True))
    with get_db_session() as session:
        shop = update_shop_profile(session, g.current_shop_id, updates)
    return success_response({"shop": shop}, message="Shop profile updated.")


@shop_bp.get("/link-requests")
@require_auth(roles=("SHOPKEEPER",))
def get_link_requests():
    status_filter = request.args.get("status")
    if status_filter:
        status_filter = status_filter.strip().upper()
    with get_db_session() as session:
        items = list_shop_link_requests(session, g.current_shop_id, status_filter=status_filter)
    return success_response({"requests": items})


@shop_bp.patch("/link-requests/<request_id>")
@require_auth(roles=("SHOPKEEPER",))
def patch_link_request(request_id: str):
    req_uuid = parse_uuid(request_id, "link request ID")
    payload = request.get_json(silent=True) or {}
    action = payload.get("action")
    with get_db_session() as session:
        updated = review_link_request(session, g.current_shop_id, g.current_user_id, req_uuid, action)
    return success_response({"request": updated}, message="Link request updated.")
