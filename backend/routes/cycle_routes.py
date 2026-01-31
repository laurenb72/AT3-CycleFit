from flask import Blueprint, jsonify

cycle_bp = Blueprint("cycle", __name__, url_prefix="/cycle")

@cycle_bp.get("/ping")
def ping():
    return jsonify(message="cycle routes ok"), 200
