from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from bson import ObjectId

user_bp = Blueprint("users", __name__, url_prefix="/users")


@user_bp.get("/me")
@token_required
def me():
    db = get_db()
    users = db["users"]

    # Projection excludes passwordHash so it can never leak to the client
    user = users.find_one({"_id": ObjectId(request.user_id)}, {"passwordHash": 0})
    if not user:
        return jsonify(error="User not found"), 404

    user["_id"] = str(user["_id"])
    return jsonify(user), 200


@user_bp.put("/profile")
@token_required
def update_profile():
    data = request.get_json(silent=True) or {}

    goal = data.get("goal")
    experience = data.get("experienceLevel")
    lifestyle = data.get("lifestyle")

    # Whitelisting prevents unexpected values and keeps analytics/UI mapping simple
    allowed_goals = {"fat_loss", "strength", "endurance"}
    allowed_exp = {"beginner", "intermediate", "advanced"}
    allowed_life = {"low", "moderate", "high_activity"}

    if goal not in allowed_goals:
        return jsonify(error="Invalid goal"), 400
    if experience not in allowed_exp:
        return jsonify(error="Invalid experienceLevel"), 400
    if lifestyle not in allowed_life:
        return jsonify(error="Invalid lifestyle"), 400

    db = get_db()
    users = db["users"]

    # Dot-notation updates only the nested profile fields, leaving the rest unchanged
    users.update_one(
        {"_id": ObjectId(request.user_id)},
        {
            "$set": {
                "profile.goal": goal,
                "profile.experienceLevel": experience,
                "profile.lifestyle": lifestyle,
            }
        },
    )

    return jsonify(message="Profile updated"), 200