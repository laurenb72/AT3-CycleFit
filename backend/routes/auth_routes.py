from flask import Blueprint, jsonify

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

@auth_bp.get("/ping")
def ping():
    return jsonify(message="auth routes ok"), 200
