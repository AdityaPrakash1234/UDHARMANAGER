import logging

from flask import Flask
from flask_cors import CORS
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.config.database import configure_database
from app.config.settings import Settings
from app.routes.auth_routes import auth_bp
from app.routes.customer_portal_routes import customer_portal_bp
from app.routes.customer_routes import customers_bp
from app.routes.health_routes import health_bp
from app.routes.notification_routes import notifications_bp
from app.routes.shop_routes import shop_bp
from app.routes.transaction_routes import transactions_bp
from app.utils.responses import APIError, error_response
from app.utils.validators import ValidationError

logger = logging.getLogger(__name__)


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config["TESTING"] = bool(test_config and test_config.get("TESTING", False))

    if test_config and test_config.get("DATABASE_URL"):
        configure_database(test_config["DATABASE_URL"])

    allowed_origins = [
        origin.strip().rstrip("/")
        for origin in Settings.FRONTEND_URL.split(",")
        if origin.strip()
    ]
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    )

    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(shop_bp)
    app.register_blueprint(customers_bp)
    app.register_blueprint(transactions_bp)
    app.register_blueprint(customer_portal_bp)
    app.register_blueprint(notifications_bp)

    @app.errorhandler(APIError)
    def handle_api_error(err: APIError):
        return error_response(err.message, status_code=err.status_code, code=err.code, details=err.details)

    @app.errorhandler(ValidationError)
    def handle_validation_error(err: ValidationError):
        details = {"field": err.field} if err.field else None
        return error_response(err.message, status_code=400, code="VALIDATION_ERROR", details=details)

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(err: IntegrityError):
        logger.warning("Database integrity error: %s", str(err))
        return error_response(
            "This operation conflicts with an existing record.",
            status_code=409,
            code="CONFLICT",
        )

    @app.errorhandler(SQLAlchemyError)
    def handle_db_error(err: SQLAlchemyError):
        logger.exception("Database error occurred")
        return error_response("A database error occurred. Please try again.", status_code=500, code="DB_ERROR")

    @app.errorhandler(404)
    def handle_not_found(_err):
        return error_response("Requested resource not found.", status_code=404, code="NOT_FOUND")

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return error_response("HTTP method not allowed.", status_code=405, code="METHOD_NOT_ALLOWED")

    @app.errorhandler(Exception)
    def handle_unexpected_error(err: Exception):
        logger.exception("Unhandled exception: %s", str(err))
        return error_response("An unexpected server error occurred.", status_code=500, code="INTERNAL_ERROR")

    return app
