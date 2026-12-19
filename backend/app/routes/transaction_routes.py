from flask import Blueprint, g, request
from sqlalchemy import select

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.models import ShopCustomer, Transaction
from app.schemas.transaction_schema import (
    parse_create_transaction,
    parse_delete_transaction,
    parse_edit_transaction,
)
from app.services.transaction_service import (
    create_transaction,
    edit_transaction,
    get_shop_transaction_detail,
    list_shop_transactions,
    soft_delete_transaction,
)
from app.utils.responses import APIError, success_response
from app.utils.validators import parse_pagination, parse_uuid

transactions_bp = Blueprint("transactions", __name__, url_prefix="/api/transactions")


@transactions_bp.post("")
@require_auth(roles=("SHOPKEEPER",))
def add_transaction():
    data = parse_create_transaction(request.get_json(silent=True))
    with get_db_session() as session:
        result = create_transaction(session, g.current_shop_id, g.current_user_id, data)
    return success_response(result, message="Transaction recorded successfully.", status_code=201)


@transactions_bp.get("")
@require_auth(roles=("SHOPKEEPER",))
def get_transactions():
    shop_customer_id = request.args.get("shop_customer_id")
    cust_uuid = parse_uuid(shop_customer_id, "customer ID") if shop_customer_id else None
    tx_type = request.args.get("transaction_type")
    if tx_type:
        tx_type = tx_type.strip().upper()
    include_deleted = request.args.get("include_deleted", "false").lower() == "true"
    page, limit = parse_pagination(request.args)
    with get_db_session() as session:
        items, meta = list_shop_transactions(
            session,
            g.current_shop_id,
            shop_customer_id=cust_uuid,
            tx_type=tx_type,
            include_deleted=include_deleted,
            page=page,
            limit=limit,
        )
    return success_response({"transactions": items}, meta=meta)


@transactions_bp.get("/<transaction_id>")
@require_auth(roles=("SHOPKEEPER",))
def get_transaction(transaction_id: str):
    tx_uuid = parse_uuid(transaction_id, "transaction ID")
    with get_db_session() as session:
        tx = get_shop_transaction_detail(session, g.current_shop_id, tx_uuid)
    return success_response({"transaction": tx})


@transactions_bp.patch("/<transaction_id>")
@require_auth(roles=("SHOPKEEPER",))
def patch_transaction(transaction_id: str):
    tx_uuid = parse_uuid(transaction_id, "transaction ID")
    payload = request.get_json(silent=True)
    with get_db_session() as session:
        existing_tx = session.execute(
            select(Transaction)
            .join(ShopCustomer, Transaction.shop_customer_id == ShopCustomer.id)
            .where(Transaction.id == tx_uuid, ShopCustomer.shop_id == g.current_shop_id)
        ).scalar_one_or_none()
        if existing_tx is None:
            raise APIError("Transaction not found.", status_code=404, code="TRANSACTION_NOT_FOUND")
        updates = parse_edit_transaction(payload, existing_tx.transaction_type)
        result = edit_transaction(session, g.current_shop_id, g.current_user_id, tx_uuid, updates)
    return success_response(result, message="Transaction updated successfully.")


@transactions_bp.delete("/<transaction_id>")
@require_auth(roles=("SHOPKEEPER",))
def delete_transaction(transaction_id: str):
    tx_uuid = parse_uuid(transaction_id, "transaction ID")
    payload = request.get_json(silent=True)
    reason = parse_delete_transaction(payload)
    with get_db_session() as session:
        result = soft_delete_transaction(session, g.current_shop_id, g.current_user_id, tx_uuid, reason)
    return success_response(result, message="Transaction removed successfully.")
