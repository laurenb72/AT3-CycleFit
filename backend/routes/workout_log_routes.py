from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.validators import is_valid_iso_date

workout_log_bp = Blueprint("workout_logs", __name__, url_prefix="/workout-logs")


@workout_log_bp.get("/range")
@token_required
def get_logs_range():
    from_str = request.args.get("from")
    to_str = request.args.get("to")

    if not is_valid_iso_date(from_str) or not is_valid_iso_date(to_str):
        return jsonify(error="from and to must be YYYY-MM-DD"), 400

    db = get_db()
    logs = db["workout_logs"]

    # Range query returns a time-ordered list for charts and progress summaries
    items = list(
        logs.find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        ).sort("date", 1)
    )

    return jsonify(items=items, count=len(items)), 200