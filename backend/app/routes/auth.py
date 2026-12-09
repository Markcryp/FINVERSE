
import re

from flask import Blueprint, jsonify, request, session
from flask_wtf.csrf import generate_csrf
from sqlalchemy.exc import IntegrityError

from app import db, limiter
from app.models.user import User


auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def create_user_session(user):
    """Create an authenticated session for the user."""
    session.clear()
    session["user_id"] = user.id
    session.permanent = True


@auth_bp.route("/csrf", methods=["GET"])
def csrf_token():
    """Issue a CSRF token for frontend requests."""
    return jsonify({
        "csrf_token": generate_csrf()
    }), 200


@auth_bp.route("/register", methods=["POST"])
@limiter.limit("3 per hour")
def register():
    """Register a new FINVERSE account."""

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "A valid JSON request is required."
        }), 400

    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not isinstance(password, str):
        return jsonify({
            "error": "Password must be valid text."
        }), 400

    if not username or not email or not password:
        return jsonify({
            "error": "Username, email and password are required."
        }), 400

    if len(username) < 3 or len(username) > 50:
        return jsonify({
            "error": "Username must be between 3 and 50 characters."
        }), 400

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({
            "error": "Please provide a valid email address."
        }), 400

    if len(email) > 120:
        return jsonify({
            "error": "Email address is too long."
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters."
        }), 400

    if len(password) > 128:
        return jsonify({
            "error": "Password cannot exceed 128 characters."
        }), 400

    existing_user = User.query.filter(
        (User.username == username) |
        (User.email == email)
    ).first()

    if existing_user:
        return jsonify({
            "error": "Username or email is already registered."
        }), 409

    try:
        user = User(
            username=username,
            email=email
        )

        user.set_password(password)

        db.session.add(user)
        db.session.commit()

        create_user_session(user)

        return jsonify({
            "message": "Account created successfully",
            "user": user.to_dict()
        }), 201

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": "Username or email is already registered."
        }), 409

    except Exception:
        db.session.rollback()

        auth_bp.logger.exception(
            "Account registration failed"
        )

        return jsonify({
            "error": "Account registration failed. Please try again."
        }), 500


@auth_bp.route("/login", methods=["POST"])
@limiter.limit("5 per minute")
def login():
    """Authenticate an existing FINVERSE user."""

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "A valid JSON request is required."
        }), 400

    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not email or not isinstance(password, str) or not password:
        return jsonify({
            "error": "Email and password are required."
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "error": "Invalid email or password."
        }), 401

    create_user_session(user)

    return jsonify({
        "message": "Login successful",
        "user": user.to_dict()
    }), 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    """Log out the current user."""

    session.clear()

    return jsonify({
        "message": "Logged out successfully."
    }), 200


@auth_bp.route("/me", methods=["GET"])
def current_user():
    """Return the currently authenticated user."""

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "user": None
        }), 200

    user = db.session.get(User, user_id)

    if not user:
        session.clear()

        return jsonify({
            "user": None
        }), 200

    return jsonify({
        "user": user.to_dict()
    }), 200
