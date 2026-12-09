
import os

from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_wtf.csrf import CSRFProtect
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from sqlalchemy import text

from config import Config


db = SQLAlchemy()
migrate = Migrate()
csrf = CSRFProtect()

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[],
    storage_uri=os.getenv(
        "RATELIMIT_STORAGE_URI",
        "memory://"
    ),
)


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    frontend_origins = [
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:5173"
        ).split(",")
        if origin.strip()
    ]

    CORS(
        app,
        supports_credentials=True,
        origins=frontend_origins,
        allow_headers=[
            "Content-Type",
            "X-CSRFToken",
            "X-CSRF-Token",
        ],
        methods=[
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ],
        max_age=600,
    )

    db.init_app(app)
    migrate.init_app(app, db)
    csrf.init_app(app)
    limiter.init_app(app)

    from app import models
    from app.routes.auth import auth_bp
    from app.routes.finance import finance_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(finance_bp)

    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = (
            "strict-origin-when-cross-origin"
        )
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"

        return response

    @app.route("/")
    def home():
        return {
            "application": "FINVERSE",
            "message": "Welcome to FINVERSE API",
            "status": "running",
        }, 200

    @app.route("/api/health")
    def health():
        try:
            with db.engine.connect() as connection:
                connection.execute(text("SELECT 1"))

            return {
                "application": "FINVERSE",
                "status": "healthy",
                "database": "connected",
            }, 200

        except Exception:
            app.logger.exception("Database health check failed")

            return {
                "application": "FINVERSE",
                "status": "unhealthy",
                "database": "disconnected",
            }, 503

    return app
