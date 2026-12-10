
import os
import re
import secrets
from functools import wraps

from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    flash,
    session
)

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from dotenv import load_dotenv
from database import get_db_connection


# ============================================================
# APPLICATION CONFIGURATION
# ============================================================

load_dotenv()

app = Flask(__name__)

secret_key = (
    os.getenv("FLASK_SECRET_KEY")
    or os.getenv("SECRET_KEY")
)

if not secret_key:
    raise RuntimeError(
        "FLASK_SECRET_KEY is missing. "
        "Configure it in your .env file."
    )

app.secret_key = secret_key

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# ============================================================
# AUTHENTICATION AND ACCESS CONTROL
# ============================================================

def login_required(route_function):
    @wraps(route_function)
    def wrapper(*args, **kwargs):

        if "user_id" not in session:
            flash("Please log in to continue.", "error")
            return redirect(url_for("login"))

        return route_function(*args, **kwargs)

    return wrapper


def role_required(*allowed_roles):
    def decorator(route_function):

        @wraps(route_function)
        def wrapper(*args, **kwargs):

            if "user_id" not in session:
                flash("Please log in to continue.", "error")
                return redirect(url_for("login"))

            if session.get("role") not in allowed_roles:
                flash(
                    "You are not authorized to access this page.",
                    "error"
                )
                return redirect(url_for("home"))

            return route_function(*args, **kwargs)

        return wrapper

    return decorator


def redirect_by_role():

    role = session.get("role")

    if role == "admin":
        return redirect(url_for("admin_dashboard"))

    elif role == "caregiver":
        return redirect(url_for("caregiver_dashboard"))

    elif role in ("patient", "pharmacist"):
        return redirect(url_for("dashboard"))

    session.clear()
    return redirect(url_for("login"))


# ============================================================
# HOME ROUTE
# ============================================================

@app.route("/")
def home():

    if "user_id" not in session:
        return redirect(url_for("login"))

    return redirect_by_role()


# ============================================================
# REGISTRATION
# ============================================================

@app.route("/register", methods=["GET", "POST"])
def register():

    if "user_id" in session:
        return redirect(url_for("home"))

    if request.method == "POST":

        full_name = request.form.get("full_name", "").strip()
        username = request.form.get("username", "").strip()
        email = request.form.get("email", "").strip().lower()

        phone = request.form.get("phone", "").strip() or None
        date_of_birth = (
            request.form.get("date_of_birth", "").strip() or None
        )

        role = request.form.get("role", "").strip()

        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")

        # Public registration is restricted to patients and caregivers.
        if role not in ("patient", "caregiver"):
            flash("Invalid account type.", "error")
            return render_template("register.html")

        if not full_name or not username or not email or not password:
            flash("Please fill in all required fields.", "error")
            return render_template("register.html")

        if not re.fullmatch(r"[A-Za-z0-9_-]{3,50}", username):
            flash(
                "Username must be 3-50 characters and contain only "
                "letters, numbers, underscores, or hyphens.",
                "error"
            )
            return render_template("register.html")

        if len(password) < 8:
            flash(
                "Password must contain at least 8 characters.",
                "error"
            )
            return render_template("register.html")

        if password != confirm_password:
            flash("Passwords do not match.", "error")
            return render_template("register.html")

        password_hash = generate_password_hash(password)

        connection = None
        cursor = None

        try:

            connection = get_db_connection()
            cursor = connection.cursor(dictionary=True)

            # Check for existing username or email.
            cursor.execute("""
                SELECT user_id
                FROM users
                WHERE username = %s OR email = %s
                LIMIT 1
            """, (username, email))

            existing_user = cursor.fetchone()

            if existing_user:
                flash(
                    "Username or email is already registered.",
                    "error"
                )
                return render_template("register.html")

            # Create the main user account.
            cursor.execute("""
                INSERT INTO users
                    (full_name, username, email, password_hash, role)
                VALUES
                    (%s, %s, %s, %s, %s)
            """, (
                full_name,
                username,
                email,
                password_hash,
                role
            ))

            user_id = cursor.lastrowid

            # Create the role-specific record.
            if role == "patient":

                invite_code = secrets.token_hex(4).upper()

                cursor.execute("""
                    INSERT INTO patients
                        (user_id, phone, date_of_birth, invite_code)
                    VALUES
                        (%s, %s, %s, %s)
                """, (
                    user_id,
                    phone,
                    date_of_birth,
                    invite_code
                ))

            elif role == "caregiver":

                cursor.execute("""
                    INSERT INTO caregivers
                        (user_id, phone)
                    VALUES
                        (%s, %s)
                """, (
                    user_id,
                    phone
                ))

            connection.commit()

            flash(
                "Registration successful! You can now log in.",
                "success"
            )

            return redirect(url_for("login"))

        except Exception as e:

            if connection:
                connection.rollback()

            print("Registration error:", e)

            flash(
                "Registration failed. Please try again.",
                "error"
            )

            return render_template("register.html")

        finally:

            if cursor:
                cursor.close()

            if connection:
                connection.close()

    return render_template("register.html")


# ============================================================
# LOGIN
# ============================================================

@app.route("/login", methods=["GET", "POST"])
def login():

    if "user_id" in session:
        return redirect(url_for("home"))

    if request.method == "POST":

        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        if not username or not password:
            flash(
                "Please enter your username and password.",
                "error"
            )
            return render_template("login.html")

        connection = None
        cursor = None

        try:

            connection = get_db_connection()
            cursor = connection.cursor(dictionary=True)

            cursor.execute("""
                SELECT
                    user_id,
                    full_name,
                    username,
                    email,
                    password_hash,
                    role
                FROM users
                WHERE username = %s
                LIMIT 1
            """, (username,))

            user = cursor.fetchone()

            if user and check_password_hash(
                user["password_hash"],
                password
            ):

                session.clear()

                session["user_id"] = user["user_id"]
                session["full_name"] = user["full_name"]
                session["username"] = user["username"]
                session["role"] = user["role"]

                flash(
                    f"Welcome, {user['full_name']}!",
                    "success"
                )

                return redirect_by_role()

            flash("Invalid username or password.", "error")

        except Exception as e:

            print("Login error:", e)
            flash("Unable to log in. Please try again.", "error")

        finally:

            if cursor:
                cursor.close()

            if connection:
                connection.close()

    return render_template("login.html")


# ============================================================
# PATIENT / PHARMACIST DASHBOARD
# ============================================================

@app.route("/dashboard")
@login_required
@role_required("patient", "pharmacist")
def dashboard():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                user_id,
                full_name,
                username,
                email,
                role
            FROM users
            WHERE user_id = %s
            LIMIT 1
        """, (session["user_id"],))

        user = cursor.fetchone()

        if not user:
            session.clear()
            return redirect(url_for("login"))

        patient = None
        invite_code = None

        if user["role"] == "patient":

            cursor.execute("""
                SELECT
                    patient_id,
                    user_id,
                    phone,
                    date_of_birth,
                    invite_code,
                    created_at
                FROM patients
                WHERE user_id = %s
                LIMIT 1
            """, (session["user_id"],))

            patient = cursor.fetchone()

            if patient:
                invite_code = patient["invite_code"]

        return render_template(
            "dashboard.html",
            user=user,
            patient=patient,
            invite_code=invite_code
        )

    except Exception as e:

        print("Dashboard error:", e)
        flash("Unable to load your dashboard.", "error")
        return redirect(url_for("login"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# ADMIN CONTROL CENTER
# ============================================================

@app.route("/admin")
@login_required
@role_required("admin")
def admin_dashboard():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Total registered patients.
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM patients
        """)

        total_patients = cursor.fetchone()["total"]

        # Total registered caregivers.
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM caregivers
        """)

        total_caregivers = cursor.fetchone()["total"]

        # Total patient-caregiver connections.
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM patient_caregivers
        """)

        total_links = cursor.fetchone()["total"]

        # Total registered pharmacists.
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'pharmacist'
        """)

        total_pharmacists = cursor.fetchone()["total"]

        # Retrieve all registered patients.
        cursor.execute("""
            SELECT
                p.patient_id,
                u.full_name,
                u.username,
                u.email,
                p.phone,
                p.date_of_birth,
                p.invite_code,
                p.created_at,

                (
                    SELECT COUNT(*)
                    FROM patient_caregivers pc
                    WHERE pc.patient_id = p.patient_id
                ) AS caregiver_count

            FROM patients p

            JOIN users u
                ON p.user_id = u.user_id

            ORDER BY p.created_at DESC
        """)

        patients = cursor.fetchall()

        stats = {
            "total_patients": total_patients,
            "total_caregivers": total_caregivers,
            "total_links": total_links,
            "total_pharmacists": total_pharmacists
        }

        return render_template(
            "index.html",
            stats=stats,
            patients=patients
        )

    except Exception as e:

        print("Admin dashboard error:", e)

        flash(
            "Unable to load the admin dashboard.",
            "error"
        )

        return redirect(url_for("login"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# CAREGIVER DASHBOARD
# ============================================================

@app.route("/caregiver/dashboard")
@login_required
@role_required("caregiver")
def caregiver_dashboard():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                p.patient_id,
                u.full_name,
                u.username,
                p.phone,
                p.date_of_birth,
                pc.linked_at

            FROM caregivers c

            JOIN patient_caregivers pc
                ON c.caregiver_id = pc.caregiver_id

            JOIN patients p
                ON pc.patient_id = p.patient_id

            JOIN users u
                ON p.user_id = u.user_id

            WHERE c.user_id = %s

            ORDER BY pc.linked_at DESC
        """, (session["user_id"],))

        linked_patients = cursor.fetchall()

        return render_template(
            "caregiver_dashboard.html",
            linked_patients=linked_patients
        )

    except Exception as e:

        print("Caregiver dashboard error:", e)

        flash(
            "Unable to load your linked patients.",
            "error"
        )

        return redirect(url_for("login"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# INDIVIDUAL LINKED PATIENT OVERVIEW
# ============================================================

@app.route("/caregiver/patient/<int:patient_id>")
@login_required
@role_required("caregiver")
def caregiver_patient_dashboard(patient_id):

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Verify that this patient is linked to this caregiver.
        cursor.execute("""
            SELECT
                p.patient_id,
                u.full_name,
                u.username,
                u.email,
                p.phone,
                p.date_of_birth,
                pc.linked_at

            FROM caregivers c

            JOIN patient_caregivers pc
                ON c.caregiver_id = pc.caregiver_id

            JOIN patients p
                ON pc.patient_id = p.patient_id

            JOIN users u
                ON p.user_id = u.user_id

            WHERE c.user_id = %s
              AND p.patient_id = %s

            LIMIT 1
        """, (
            session["user_id"],
            patient_id
        ))

        patient = cursor.fetchone()

        if not patient:
            return "Patient not found or not linked to your account.", 404

        return render_template(
            "caregiver_patient.html",
            patient=patient
        )

    except Exception as e:

        print("Caregiver patient page error:", e)

        flash(
            "Unable to load patient information.",
            "error"
        )

        return redirect(url_for("caregiver_dashboard"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# LINK PATIENT USING INVITATION CODE
# ============================================================

@app.route("/link_patient", methods=["POST"])
@login_required
@role_required("caregiver")
def link_patient():

    invite_code = request.form.get(
        "invite_code", ""
    ).strip().upper()

    if not invite_code:
        flash(
            "Please enter a patient invitation code.",
            "error"
        )
        return redirect(url_for("caregiver_dashboard"))

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Find the patient using the invitation code.
        cursor.execute("""
            SELECT
                patient_id,
                user_id
            FROM patients
            WHERE invite_code = %s
            LIMIT 1
        """, (invite_code,))

        patient = cursor.fetchone()

        if not patient:
            flash("Invalid patient invitation code.", "error")
            return redirect(url_for("caregiver_dashboard"))

        # Find the caregiver account.
        cursor.execute("""
            SELECT caregiver_id
            FROM caregivers
            WHERE user_id = %s
            LIMIT 1
        """, (session["user_id"],))

        caregiver = cursor.fetchone()

        if not caregiver:
            flash("Caregiver profile not found.", "error")
            return redirect(url_for("caregiver_dashboard"))

        if patient["user_id"] == session["user_id"]:
            flash(
                "You cannot link your own account as a patient.",
                "error"
            )
            return redirect(url_for("caregiver_dashboard"))

        # Create the caregiver-patient relationship.
        cursor.execute("""
            INSERT IGNORE INTO patient_caregivers
                (patient_id, caregiver_id)
            VALUES
                (%s, %s)
        """, (
            patient["patient_id"],
            caregiver["caregiver_id"]
        ))

        connection.commit()

        if cursor.rowcount == 0:
            flash(
                "This patient is already linked to your account.",
                "success"
            )
        else:
            flash("Patient linked successfully!", "success")

        return redirect(url_for("caregiver_dashboard"))

    except Exception as e:

        if connection:
            connection.rollback()

        print("Patient linking error:", e)

        flash(
            "Unable to link patient. Please try again.",
            "error"
        )

        return redirect(url_for("caregiver_dashboard"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# ACCOUNT SETTINGS - CHANGE USERNAME / PASSWORD
# ============================================================

@app.route("/account_settings", methods=["POST"])
@login_required
def account_settings():

    current_password = request.form.get("current_password", "")

    new_username = (
        request.form.get("username")
        or request.form.get("new_username")
        or session.get("username", "")
    ).strip()

    new_password = request.form.get("new_password", "")

    confirm_password = (
        request.form.get("confirm_password")
        or request.form.get("confirm_new_password")
        or ""
    )

    if not current_password:
        flash("Please enter your current password.", "error")
        return redirect(url_for("home"))

    if not re.fullmatch(r"[A-Za-z0-9_-]{3,50}", new_username):
        flash("Invalid username format.", "error")
        return redirect(url_for("home"))

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                user_id,
                username,
                password_hash
            FROM users
            WHERE user_id = %s
            LIMIT 1
        """, (session["user_id"],))

        user = cursor.fetchone()

        if not user:
            session.clear()
            return redirect(url_for("login"))

        # Verify the current password.
        if not check_password_hash(
            user["password_hash"],
            current_password
        ):

            flash("Current password is incorrect.", "error")
            return redirect(url_for("home"))

        # Check username availability.
        if new_username != user["username"]:

            cursor.execute("""
                SELECT user_id
                FROM users
                WHERE username = %s
                  AND user_id != %s
                LIMIT 1
            """, (
                new_username,
                session["user_id"]
            ))

            existing_user = cursor.fetchone()

            if existing_user:
                flash("That username is already taken.", "error")
                return redirect(url_for("home"))

        # Keep the existing password unless a new one is supplied.
        password_hash = user["password_hash"]

        if new_password:

            if len(new_password) < 8:
                flash(
                    "New password must contain at least 8 characters.",
                    "error"
                )
                return redirect(url_for("home"))

            if new_password != confirm_password:
                flash("New passwords do not match.", "error")
                return redirect(url_for("home"))

            password_hash = generate_password_hash(new_password)

        cursor.execute("""
            UPDATE users
            SET username = %s,
                password_hash = %s
            WHERE user_id = %s
        """, (
            new_username,
            password_hash,
            session["user_id"]
        ))

        connection.commit()

        session["username"] = new_username

        flash(
            "Account settings updated successfully!",
            "success"
        )

        return redirect(url_for("home"))

    except Exception as e:

        if connection:
            connection.rollback()

        print("Account settings error:", e)

        flash(
            "Unable to update account settings.",
            "error"
        )

        return redirect(url_for("home"))

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# LOGOUT
# ============================================================

@app.route("/logout")
def logout():

    session.clear()

    flash(
        "You have been logged out successfully.",
        "success"
    )

    return redirect(url_for("login"))


# ============================================================
# APPLICATION ENTRY POINT
# ============================================================

if __name__ == "__main__":

    debug_mode = os.getenv("FLASK_DEBUG", "0").lower() in (
        "1", "true", "yes"
    )

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=debug_mode
    )
