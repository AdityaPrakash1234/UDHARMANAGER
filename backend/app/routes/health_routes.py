from flask import Blueprint
from sqlalchemy import text

from app.config.database import get_db_session
from app.utils.responses import error_response, success_response

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    try:
        with get_db_session() as session:
            session.execute(text("SELECT 1"))
        return success_response({"status": "ok", "database": "connected"})
    except Exception:
        return error_response("Service database unavailable.", status_code=503, code="DB_UNAVAILABLE")
