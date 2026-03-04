from functools import wraps
from flask import request, jsonify
from utils.auth import decode_jwt


def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")

        # Client must send: Authorisation: Bearer <token>
        if not auth_header.startswith("Bearer "):
            return jsonify(error="Missing or invalid Authorizsation header"), 401

        token = auth_header.replace("Bearer ", "").strip()
        try:
            payload = decode_jwt(token)
            # Attach user_id to the request object so route handlers can access it
            request.user_id = payload["sub"]
        except Exception:
            return jsonify(error="Invalid or expired token"), 401

        return fn(*args, **kwargs)

    return wrapper