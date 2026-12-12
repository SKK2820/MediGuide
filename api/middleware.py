from functools import wraps

from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from database import get_db_connection

TOKEN_SALT = "mediguide-mobile-auth-v1"
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


def _serializer():
    return URLSafeTimedSerializer(current_app.secret_key, salt=TOKEN_SALT)


def create_access_token(user_id):
    return _serializer().dumps({"user_id": int(user_id)})


def mobile_auth_required(route_function):
    @wraps(route_function)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        scheme, _, token = header.partition(" ")
        if scheme.lower() != "bearer" or not token.strip():
            return jsonify({"ok": False, "error": "Authentication token required."}), 401

        try:
            payload = _serializer().loads(token.strip(), max_age=TOKEN_MAX_AGE_SECONDS)
            user_id = int(payload["user_id"])
        except SignatureExpired:
            return jsonify({"ok": False, "error": "Your session has expired. Please log in again."}), 401
        except (BadSignature, KeyError, TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid authentication token."}), 401

        connection = None
        cursor = None
        try:
            connection = get_db_connection()
            if connection is None:
                return jsonify({"ok": False, "error": "Database is temporarily unavailable."}), 503
            cursor = connection.cursor(dictionary=True)
            cursor.execute(
                """SELECT user_id, full_name, username, email, role
                   FROM users WHERE user_id = %s LIMIT 1""",
                (user_id,),
            )
            user = cursor.fetchone()
            if not user:
                return jsonify({"ok": False, "error": "Account not found."}), 401
            g.current_user = user
        except Exception:
            current_app.logger.exception("Mobile token verification failed")
            return jsonify({"ok": False, "error": "Unable to verify your session."}), 500
        finally:
            if cursor:
                cursor.close()
            if connection:
                connection.close()

        return route_function(*args, **kwargs)

    return wrapper
