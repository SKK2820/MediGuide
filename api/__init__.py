from flask import Blueprint

api_bp = Blueprint("api", __name__, url_prefix="/api/v1")

from . import auth  # noqa: E402,F401
from . import documents  # noqa: E402,F401
