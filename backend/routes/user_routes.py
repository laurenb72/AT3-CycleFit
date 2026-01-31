from flask import Blueprint, jsonify

user_bp = Blueprint("users", __name__, url_prefix="/users")

@user_bp.get("/ping")
def ping():
    return jsonify(message="user routes ok"), 200
