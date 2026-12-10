

import os

from flask import Flask, abort, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_wtf.csrf import CSRFProtect
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from sqlalchemy import text
from werkzeug.utils import safe_join

from config import Config


db = SQLAlchemy()
migrate = Migrate()
csrf = CSRFProtect()

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[],
    storage_uri=os.getenv("RATELIMIT_STORAGE_URI", "memory://"),
)


def create_app():
    # Locate the React production build
    project_root = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..")
    )

    frontend_dist = os.path.join(
        project_root, "frontend", "dist"
    )

    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)

    # CORS remains available for local frontend development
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
        index_path = os.path.join(frontend_dist, "index.html")

        if os.path.isfile(index_path):
            return send_from_directory(frontend_dist, "index.html")

        return {
            "application": "FINVERSE",
            "message": "Frontend build not found",
            "status": "backend running",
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

    # Serve React assets and handle React Router URLs
    @app.route("/<path:requested_path>")
    def serve_frontend(requested_path):
        # Never send the React page for unknown API endpoints
        if requested_path == "api" or requested_path.startswith("api/"):
            abort(404)

        safe_path = safe_join(frontend_dist, requested_path)

        if safe_path and os.path.isfile(safe_path):
            return send_from_directory(
                frontend_dist,
                requested_path
            )

        index_path = os.path.join(frontend_dist, "index.html")

        if os.path.isfile(index_path):
            return send_from_directory(frontend_dist, "index.html")

        abort(404)

    return app
