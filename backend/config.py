
import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Config:
    # Application secrets
    SECRET_KEY = os.getenv("SECRET_KEY")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    # Database
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Validate essential configuration
    if not SECRET_KEY:
        raise RuntimeError(
            "SECRET_KEY is missing. Set it in your backend environment."
        )

    if not SQLALCHEMY_DATABASE_URI:
        raise RuntimeError(
            "DATABASE_URL is missing. Set it in your backend environment."
        )

    # Session security
    SESSION_COOKIE_NAME = "finverse_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = True
    PERMANENT_SESSION_LIFETIME = timedelta(days=7)

    # CSRF protection
    WTF_CSRF_ENABLED = True
    WTF_CSRF_TIME_LIMIT = 3600
    WTF_CSRF_CHECK_DEFAULT = True
    WTF_CSRF_HEADERS = ["X-CSRFToken", "X-CSRF-Token"]
