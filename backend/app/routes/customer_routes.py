from flask import Blueprint, g, request

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.schemas.customer_schema import (
    parse_create_customer,
    parse_customer_status,
    parse_update_customer,
)
from app.services.customer_service import (
    create_shop_customer,
    get_shop_customer_detail,
    list_shop_customers,
    update_shop_customer,
    update_shop_customer_status,
)
from app.services.ledger_service import get_shop_customer_ledger
from app.utils.responses import success_response
from app.utils.validators import parse_pagination, parse_uuid

customers_bp = Blueprint("customers", __name__, url_prefix="/api/customers")


@customers_bp.post("")
@require_auth(roles=("SHOPKEEPER",))
def create_customer():
    data = parse_create_customer(request.get_json(silent=True))
    with get_db_session() as session:
        customer = create_shop_customer(session, g.current_shop_id, data)
    return success_response({"customer": customer}, message="Customer added successfully.", status_code=201)


@customers_bp.get("")
@require_auth(roles=("SHOPKEEPER",))
def list_customers():
    search = request.args.get("search")
    status_filter = request.args.get("status")
    if status_filter:
        status_filter = status_filter.strip().upper()
    page, limit = parse_pagination(request.args)
    with get_db_session() as session:
        items, meta = list_shop_customers(
            session, g.current_shop_id, search=search, status_filter=status_filter, page=page, limit=limit
        )
    return success_response({"customers": items}, meta=meta)


@customers_bp.get("/<customer_id>")
@require_auth(roles=("SHOPKEEPER",))
def get_customer(customer_id: str):
    cust_uuid = parse_uuid(customer_id, "customer ID")
    with get_db_session() as session:
        customer = get_shop_customer_detail(session, g.current_shop_id, cust_uuid)
    return success_response({"customer": customer})


@customers_bp.patch("/<customer_id>")
@require_auth(roles=("SHOPKEEPER",))
def patch_customer(customer_id: str):
    cust_uuid = parse_uuid(customer_id, "customer ID")
    updates = parse_update_customer(request.get_json(silent=True))
    with get_db_session() as session:
        customer = update_shop_customer(session, g.current_shop_id, cust_uuid, updates)
    return success_response({"customer": customer}, message="Customer details updated.")


@customers_bp.patch("/<customer_id>/status")
@require_auth(roles=("SHOPKEEPER",))
def patch_customer_status(customer_id: str):
    cust_uuid = parse_uuid(customer_id, "customer ID")
    status = parse_customer_status(request.get_json(silent=True))
    with get_db_session() as session:
        customer = update_shop_customer_status(session, g.current_shop_id, cust_uuid, status)
    return success_response({"customer": customer}, message=f"Customer marked as {status.lower()}.")


@customers_bp.get("/<customer_id>/ledger")
@require_auth(roles=("SHOPKEEPER",))
def get_customer_ledger(customer_id: str):
    cust_uuid = parse_uuid(customer_id, "customer ID")
    include_deleted = request.args.get("include_deleted", "false").lower() == "true"
    with get_db_session() as session:
        ledger = get_shop_customer_ledger(session, g.current_shop_id, cust_uuid, include_deleted=include_deleted)
    return success_response(ledger)
