import re
import secrets
from datetime import date

from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db_connection
from . import api_bp
from .middleware import create_access_token, mobile_auth_required

USERNAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,50}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _json_error(message, status=400):
    return jsonify({"ok": False, "error": message}), status


def _required_text(data, key, label, maximum=None):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} is required.")
    value = value.strip()
    if maximum and len(value) > maximum:
        raise ValueError(f"{label} must be {maximum} characters or fewer.")
    return value


def _register_account(role):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _json_error("A JSON request body is required.")

    try:
        full_name = _required_text(data, "full_name", "Full name", 100)
        username = _required_text(data, "username", "Username", 50)
        email = _required_text(data, "email", "Email", 150).lower()
        password = _required_text(data, "password", "Password")
        confirm_password = _required_text(data, "confirm_password", "Confirm password")
        phone = data.get("phone", "")
        phone = phone.strip() if isinstance(phone, str) else ""
        if phone and len(phone) > 20:
            raise ValueError("Phone number must be 20 characters or fewer.")
        if not USERNAME_RE.fullmatch(username):
            raise ValueError("Username must be 3-50 characters and contain only letters, numbers, underscores or hyphens.")
        if not EMAIL_RE.fullmatch(email):
            raise ValueError("Enter a valid email address.")
        if len(password) < 8:
            raise ValueError("Password must contain at least 8 characters.")
        if password != confirm_password:
            raise ValueError("Passwords do not match.")

        dob = None
        if role == "patient":
            dob_value = data.get("date_of_birth", "")
            if not isinstance(dob_value, str) or not dob_value.strip():
                raise ValueError("Date of birth is required for patient registration.")
            try:
                dob = date.fromisoformat(dob_value.strip())
            except ValueError:
                raise ValueError("Date of birth must use YYYY-MM-DD format.")
            if dob > date.today():
                raise ValueError("Date of birth cannot be in the future.")

    except ValueError as error:
        return _json_error(str(error))

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        if connection is None:
            return _json_error("Database is temporarily unavailable.", 503)
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT user_id FROM users WHERE username = %s OR email = %s LIMIT 1",
            (username, email),
        )
        if cursor.fetchone():
            return _json_error("Username or email is already registered.", 409)

        cursor.execute(
            """INSERT INTO users (full_name, username, email, password_hash, role)
               VALUES (%s, %s, %s, %s, %s)""",
            (full_name, username, email, generate_password_hash(password), role),
        )
        user_id = cursor.lastrowid
        invite_code = None

        if role == "patient":
            # Retry if the extremely unlikely invite-code collision occurs.
            for _ in range(5):
                candidate = secrets.token_hex(4).upper()
                cursor.execute("SELECT patient_id FROM patients WHERE invite_code = %s", (candidate,))
                if not cursor.fetchone():
                    invite_code = candidate
                    break
            if invite_code is None:
                raise RuntimeError("Could not generate a unique patient invitation code.")
            cursor.execute(
                """INSERT INTO patients (user_id, phone, date_of_birth, invite_code)
                   VALUES (%s, %s, %s, %s)""",
                (user_id, phone or None, dob, invite_code),
            )
        else:
            cursor.execute(
                "INSERT INTO caregivers (user_id, phone) VALUES (%s, %s)",
                (user_id, phone or None),
            )

        connection.commit()
        user = {
            "user_id": user_id,
            "full_name": full_name,
            "username": username,
            "email": email,
            "role": role,
        }
        response = {"ok": True, "message": "Registration successful.", "user": user}
        if invite_code:
            response["invite_code"] = invite_code
        return jsonify(response), 201

    except Exception:
        if connection:
            connection.rollback()
        current_app.logger.exception("Mobile %s registration failed", role)
        return _json_error("Registration could not be completed. Please try again.", 500)
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@api_bp.post("/auth/register/patient")
def register_patient():
    return _register_account("patient")


@api_bp.post("/auth/register/caregiver")
def register_caregiver():
    return _register_account("caregiver")


@api_bp.post("/auth/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _json_error("A JSON request body is required.")
    username = data.get("username")
    password = data.get("password")
    if not isinstance(username, str) or not username.strip() or not isinstance(password, str) or not password:
        return _json_error("Username and password are required.")

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        if connection is None:
            return _json_error("Database is temporarily unavailable.", 503)
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """SELECT user_id, full_name, username, email, password_hash, role
               FROM users WHERE username = %s LIMIT 1""",
            (username.strip(),),
        )
        user = cursor.fetchone()
        if not user or not check_password_hash(user["password_hash"], password):
            return _json_error("Invalid username or password.", 401)

        public_user = {
            "user_id": user["user_id"],
            "full_name": user["full_name"],
            "username": user["username"],
            "email": user["email"],
            "role": user["role"],
        }
        return jsonify({
            "ok": True,
            "access_token": create_access_token(user["user_id"]),
            "token_type": "Bearer",
            "expires_in": 604800,
            "user": public_user,
        })
    except Exception:
        current_app.logger.exception("Mobile login failed")
        return _json_error("Unable to log in right now. Please try again.", 500)
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@api_bp.get("/auth/me")
@mobile_auth_required
def current_account():
    return jsonify({"ok": True, "user": g.current_user})
