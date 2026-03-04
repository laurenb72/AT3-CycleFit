from flask import Blueprint, jsonify, request
from datetime import datetime
from db import get_db
from utils.validators import is_valid_email, is_valid_password
from utils.auth import hash_password, verify_password, create_jwt

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


@auth_bp.post("/register")
def register():
    # silent=True prevents Flask raising if body is empty/invalid JSON
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    # Validation fails fast to avoid hitting the database unnecessarily
    if not is_valid_email(email):
        return jsonify(error="Invalid email"), 400
    if not is_valid_password(password):
        return jsonify(error="Password must be at least 8 characters"), 400

    db = get_db()
    users = db["users"]

    # Unique email constraint enforced at application level for MVP
    if users.find_one({"email": email}):
        return jsonify(error="Email already registered"), 409

    user_doc = {
        "email": email,
        "passwordHash": hash_password(password),
        "createdAt": datetime.utcnow(),
        "profile": {"goal": None, "experienceLevel": None, "lifestyle": None},
    }

    result = users.insert_one(user_doc)

    return jsonify(message="Registered", userId=str(result.inserted_id)), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    # Keep auth responses predictable: missing inputs are a 400
    if not email or not password:
        return jsonify(error="Email and password are required"), 400

    db = get_db()
    users = db["users"]
    user = users.find_one({"email": email})

    # Same error message for "not found" and "wrong password" reduces info leakage
    if not user:
        return jsonify(error="Invalid credentials"), 401

    if not verify_password(password, user["passwordHash"]):
        return jsonify(error="Invalid credentials"), 401

    # JWT "sub" contains the user id; expiry is set in utils.auth via env settings
    token = create_jwt(str(user["_id"]))
    return (
        jsonify(
            message="Logged in",
            token=token,
            userId=str(user["_id"]),
            email=user["email"],
        ),
        200,
    )