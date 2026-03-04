from datetime import datetime
from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.validators import (
    is_valid_iso_date,
    is_valid_symptoms_list,
    is_valid_mood,
    is_valid_energy,
    is_valid_sleep_hours,
)
from models.symptom_model import build_symptom_log_doc

symptom_bp = Blueprint("symptoms", __name__, url_prefix="/symptoms")


@symptom_bp.put("")
@token_required
def upsert_symptoms():
    data = request.get_json(silent=True) or {}

    date_str = data.get("date")
    symptoms = data.get("symptoms", [])
    mood = data.get("mood", "okay")
    energy = data.get("energy", 3)
    sleep_hours = data.get("sleepHours", 0)
    notes = data.get("notes", "")

    # Validators constrain input types/ranges so Mongo documents stay consistent
    if not is_valid_iso_date(date_str):
        return jsonify(error="date must be YYYY-MM-DD"), 400
    if not is_valid_symptoms_list(symptoms):
        return jsonify(error="symptoms must be a list of strings"), 400
    if not is_valid_mood(mood):
        return jsonify(error="mood must be one of: good, okay, low"), 400
    if not is_valid_energy(energy):
        return jsonify(error="energy must be an integer 1-5"), 400
    if not is_valid_sleep_hours(sleep_hours):
        return jsonify(error="sleepHours must be 0-24"), 400

    db = get_db()
    logs = db["symptom_logs"]

    # Model builder ensures the stored schema matches what the UI expects
    doc = build_symptom_log_doc(
        user_id=request.user_id,
        date_str=date_str,
        symptoms=symptoms,
        mood=mood,
        energy=energy,
        sleep_hours=sleep_hours,
        notes=notes,
    )

    # Upsert supports "edit existing day" behaviour without needing separate POST/PUT logic
    logs.update_one(
        {"userId": request.user_id, "date": date_str},
        {"$set": doc, "$setOnInsert": {"createdAt": datetime.utcnow()}},
        upsert=True,
    )

    # Return the saved record (without _id) so UI can render canonical stored values
    saved = logs.find_one({"userId": request.user_id, "date": date_str}, {"_id": 0})
    return jsonify(message="Symptoms saved", log=saved), 200


@symptom_bp.get("")
@token_required
def get_symptoms_for_date():
    date_str = request.args.get("date")
    if not is_valid_iso_date(date_str):
        return jsonify(error="date query param must be YYYY-MM-DD"), 400

    db = get_db()
    logs = db["symptom_logs"]

    doc = logs.find_one({"userId": request.user_id, "date": date_str}, {"_id": 0})
    if not doc:
        return jsonify(error="No symptom log found for this date"), 404

    return jsonify(doc), 200


@symptom_bp.get("/range")
@token_required
def get_symptoms_range():
    from_str = request.args.get("from")
    to_str = request.args.get("to")

    if not is_valid_iso_date(from_str) or not is_valid_iso_date(to_str):
        return jsonify(error="from and to must be YYYY-MM-DD"), 400

    db = get_db()
    logs = db["symptom_logs"]

    # Sorting by date string works because YYYY-MM-DD is lexicographically ordered
    items = list(
        logs.find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        ).sort("date", 1)
    )

    return jsonify(items=items, count=len(items)), 200