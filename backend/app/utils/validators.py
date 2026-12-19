from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import re
import uuid
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

try:
    IST = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    IST = timezone(timedelta(hours=5, minutes=30), "IST")
MOBILE_DIGITS_RE = re.compile(r"^\d{10}$")
USERNAME_RE = re.compile(r"^[a-zA-Z0-9_]{3,30}$")


class ValidationError(Exception):
    def __init__(self, message: str, field: str | None = None):
        super().__init__(message)
        self.message = message
        self.field = field


def normalize_mobile(raw_mobile: str | None, field: str = "mobile_number") -> str:
    """Normalize mobile number to canonical 10 digits (strips spaces, dashes, +91, leading 0)."""
    if not raw_mobile or not isinstance(raw_mobile, str):
        raise ValidationError("Mobile number is required.", field)
    cleaned = re.sub(r"[\s\-()]", "", raw_mobile.strip())
    if cleaned.startswith("+91"):
        cleaned = cleaned[3:]
    elif cleaned.startswith("91") and len(cleaned) == 12:
        cleaned = cleaned[2:]
    elif cleaned.startswith("0") and len(cleaned) == 11:
        cleaned = cleaned[1:]

    if not MOBILE_DIGITS_RE.match(cleaned):
        raise ValidationError("Enter a valid 10-digit mobile number.", field)
    return cleaned


def validate_username(raw_username: str | None) -> str:
    if not raw_username or not isinstance(raw_username, str):
        raise ValidationError("Username is required.", "username")
    cleaned = raw_username.strip().lower()
    if not USERNAME_RE.match(cleaned):
        raise ValidationError(
            "Username must be 3 to 30 characters and contain only letters, numbers, or underscores.",
            "username",
        )
    return cleaned


def validate_required_text(value: str | None, label: str, field: str, min_len: int = 2, max_len: int = 200) -> str:
    if not value or not isinstance(value, str) or not value.strip():
        raise ValidationError(f"{label} is required.", field)
    cleaned = value.strip()
    if len(cleaned) < min_len:
        raise ValidationError(f"{label} must be at least {min_len} characters.", field)
    if len(cleaned) > max_len:
        raise ValidationError(f"{label} must be at most {max_len} characters.", field)
    return cleaned


def validate_optional_text(value: str | None, label: str, field: str, max_len: int = 500) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValidationError(f"{label} must be text.", field)
    cleaned = value.strip()
    if not cleaned:
        return None
    if len(cleaned) > max_len:
        raise ValidationError(f"{label} must be at most {max_len} characters.", field)
    return cleaned


def validate_password(password: str | None, field: str = "password") -> str:
    if not password or not isinstance(password, str):
        raise ValidationError("Password is required.", field)
    if len(password) < 8:
        raise ValidationError("Password must be at least 8 characters long.", field)
    if len(password) > 128:
        raise ValidationError("Password must be at most 128 characters long.", field)
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValidationError("Password must include at least one letter and one number.", field)
    return password


def parse_decimal_amount(value, field: str = "amount") -> Decimal:
    """Parse monetary amount using exact Decimal arithmetic (never float)."""
    if value is None or isinstance(value, bool):
        raise ValidationError("Amount is required.", field)
    if isinstance(value, float):
        # Convert float safely via string representation, though clients should send strings or ints
        raw_str = str(value)
    else:
        raw_str = str(value).strip()

    if not raw_str:
        raise ValidationError("Amount is required.", field)

    try:
        dec = Decimal(raw_str)
    except InvalidOperation:
        raise ValidationError("Enter a valid numeric amount.", field)

    if dec.is_nan() or dec.is_infinite():
        raise ValidationError("Enter a valid finite amount.", field)

    if dec <= Decimal("0"):
        raise ValidationError("Amount must be greater than zero.", field)

    # Ensure at most 2 decimal places
    if dec.as_tuple().exponent < -2:
        raise ValidationError("Amount can have at most 2 decimal places.", field)

    quantized = dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if quantized > Decimal("9999999999.99"):
        raise ValidationError("Amount exceeds maximum supported limit.", field)
    return quantized


def ist_today() -> date:
    return datetime.now(IST).date()


def parse_transaction_date(raw_date: str | None, field: str = "transaction_date") -> date:
    today = ist_today()
    if raw_date is None or (isinstance(raw_date, str) and not raw_date.strip()):
        return today
    if not isinstance(raw_date, str):
        raise ValidationError("Transaction date must be formatted as YYYY-MM-DD.", field)
    try:
        parsed = date.fromisoformat(raw_date.strip())
    except ValueError:
        raise ValidationError("Transaction date must be formatted as YYYY-MM-DD.", field)

    if parsed > today:
        raise ValidationError("Transaction date cannot be in the future.", field)
    return parsed


def parse_uuid(value: str | None, label: str = "ID") -> uuid.UUID:
    if not value or not isinstance(value, str):
        raise ValidationError(f"Invalid {label}.")
    try:
        return uuid.UUID(value.strip())
    except ValueError:
        raise ValidationError(f"Invalid {label}.")


def to_utc_iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


def to_ist_display(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(IST).strftime("%d %b %Y, %I:%M %p IST")


def parse_pagination(args, default_limit: int = 20, max_limit: int = 100) -> tuple[int, int]:
    try:
        page = max(1, int(args.get("page", 1)))
    except (TypeError, ValueError):
        page = 1
    try:
        limit = int(args.get("limit", default_limit))
    except (TypeError, ValueError):
        limit = default_limit
    limit = max(1, min(limit, max_limit))
    return page, limit
