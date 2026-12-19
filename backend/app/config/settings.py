import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Application configuration loaded from environment variables."""

    FLASK_ENV: str = os.getenv("FLASK_ENV", "development")
    DEBUG: bool = FLASK_ENV == "development"
    TESTING: bool = False

    RAW_DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///udharmanager_dev.db")
    if RAW_DATABASE_URL.startswith("postgres://"):
        DATABASE_URL: str = RAW_DATABASE_URL.replace("postgres://", "postgresql://", 1)
    else:
        DATABASE_URL: str = RAW_DATABASE_URL

    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-local-udharmanager-secret-key-change-in-production")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRES_DELTA: timedelta = timedelta(hours=24)

    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:3000")
    PORT: int = int(os.getenv("PORT", "5000"))

    # Rate limiting for login attempts
    LOGIN_RATE_LIMIT_MAX_ATTEMPTS: int = int(os.getenv("LOGIN_RATE_LIMIT_MAX_ATTEMPTS", "10"))
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("LOGIN_RATE_LIMIT_WINDOW_SECONDS", "300"))
