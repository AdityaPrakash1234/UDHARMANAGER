from flask import Blueprint, g, request

from app.config.database import get_db_session
from app.middleware.auth import require_auth
from app.schemas.auth_schema import (
    parse_change_password,
    parse_customer_register,
    parse_login,
    parse_shopkeeper_register,
)
from app.services.auth_service import (
    change_user_password,
    get_current_user_profile,
    login_user,
    register_customer,
    register_shopkeeper,
)
from app.utils.responses import success_response

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/customer/register")
def customer_register():
    data = parse_customer_register(request.get_json(silent=True))
    with get_db_session() as session:
        result = register_customer(session, data)
    return success_response(result, message="Customer account created successfully.", status_code=201)


@auth_bp.post("/shopkeeper/register")
def shopkeeper_register():
    data = parse_shopkeeper_register(request.get_json(silent=True))
    with get_db_session() as session:
        result = register_shopkeeper(session, data)
    return success_response(result, message="Shopkeeper account created successfully.", status_code=201)


@auth_bp.post("/customer/login")
def customer_login():
    data = parse_login(request.get_json(silent=True))
    client_ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown").split(",")[0].strip()
    with get_db_session() as session:
        result = login_user(session, data, expected_role="CUSTOMER", client_ip=client_ip)
    return success_response(result, message="Signed in successfully.")


@auth_bp.post("/shopkeeper/login")
def shopkeeper_login():
    data = parse_login(request.get_json(silent=True))
    client_ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown").split(",")[0].strip()
    with get_db_session() as session:
        result = login_user(session, data, expected_role="SHOPKEEPER", client_ip=client_ip)
    return success_response(result, message="Signed in successfully.")


@auth_bp.post("/logout")
@require_auth()
def logout():
    resp, code = success_response({"logged_out": True}, message="Signed out successfully.")
    resp.delete_cookie("access_token")
    return resp, code


@auth_bp.post("/change-password")
@require_auth()
def change_password():
    data = parse_change_password(request.get_json(silent=True))
    with get_db_session() as session:
        change_user_password(session, g.current_user_id, data)
    return success_response({"updated": True}, message="Password changed successfully.")


@auth_bp.get("/me")
@require_auth()
def me():
    with get_db_session() as session:
        user = get_current_user_profile(session, g.current_user_id)
    return success_response({"user": user})
