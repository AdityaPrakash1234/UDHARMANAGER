from flask import jsonify


class APIError(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "BAD_REQUEST",
        details: dict | None = None,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details


def success_response(data=None, message: str | None = None, status_code: int = 200, meta: dict | None = None):
    payload: dict = {"success": True, "data": data}
    if message is not None:
        payload["message"] = message
    if meta is not None:
        payload["meta"] = meta
    return jsonify(payload), status_code


def error_response(message: str, status_code: int = 400, code: str = "ERROR", details: dict | None = None):
    error_obj: dict = {"message": message, "code": code}
    if details:
        error_obj["details"] = details
    return jsonify({"success": False, "error": error_obj}), status_code
