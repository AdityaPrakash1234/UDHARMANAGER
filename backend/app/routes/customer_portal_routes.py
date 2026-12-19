from flask import Blueprint, g, request

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.services.ledger_service import get_customer_linked_ledgers, get_customer_single_linked_ledger
from app.services.link_request_service import list_customer_link_requests, request_ledger_link
from app.utils.responses import success_response
from app.utils.validators import parse_uuid

customer_portal_bp = Blueprint("customer_portal", __name__, url_prefix="/api")


@customer_portal_bp.get("/customer/my-ledgers")
@require_auth(roles=("CUSTOMER",))
def my_ledgers():
    with get_db_session() as session:
        data = get_customer_linked_ledgers(session, g.current_user_id)
    return success_response(data)


@customer_portal_bp.get("/customer/my-ledgers/<shop_customer_id>")
@require_auth(roles=("CUSTOMER",))
def my_single_ledger(shop_customer_id: str):
    sc_uuid = parse_uuid(shop_customer_id, "ledger ID")
    with get_db_session() as session:
        data = get_customer_single_linked_ledger(session, g.current_user_id, sc_uuid)
    return success_response(data)


@customer_portal_bp.post("/ledger-link-requests")
@require_auth(roles=("CUSTOMER",))
def create_link_requests():
    payload = request.get_json(silent=True) or {}
    requested_mobile = payload.get("mobile_number")
    with get_db_session() as session:
        result = request_ledger_link(session, g.current_user_id, requested_mobile=requested_mobile)
    msg = (
        f"Created {result['created_count']} link request(s). Waiting for shopkeeper approval."
        if result["created_count"] > 0
        else "No new unlinked shop ledgers matched your mobile number."
    )
    return success_response(result, message=msg, status_code=201 if result["created_count"] > 0 else 200)


@customer_portal_bp.get("/ledger-link-requests")
@require_auth(roles=("CUSTOMER",))
def get_my_link_requests():
    with get_db_session() as session:
        items = list_customer_link_requests(session, g.current_user_id)
    return success_response({"requests": items})
