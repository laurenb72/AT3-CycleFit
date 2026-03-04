from datetime import datetime, date, timedelta
from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.cycle_logic import compute_cycle_day, phase_for_day

schedule_bp = Blueprint("schedule", __name__, url_prefix="/schedule")


def upsert_workout_log(db, user_id, week_start, day_entry, status):
    from datetime import datetime

    logs = db["workout_logs"]
    workouts = db["workouts"]

    workout_id = day_entry.get("workoutId")
    if not workout_id:
        # If the day has no workout assigned, there is nothing meaningful to log
        return

    # Extra workout fields are copied into logs to avoid extra joins at analytics time
    duration = None
    difficulty = None
    try:
        from bson import ObjectId
        w = workouts.find_one({"_id": ObjectId(workout_id)})
        if w:
            duration = w.get("duration")
            difficulty = w.get("difficulty")
    except Exception:
        pass

    doc = {
        "userId": user_id,
        "date": day_entry.get("date"),
        "weekStart": week_start,
        "workoutId": workout_id,
        "status": status,
        "phase": day_entry.get("phase"),
        "intensityTarget": day_entry.get("intensityTarget"),
        "duration": duration,
        "difficulty": difficulty,
        "updatedAt": datetime.utcnow(),
    }

    # update_one+upsert ensures one log per user per date (idempotent writes)
    logs.update_one(
        {"userId": user_id, "date": day_entry.get("date")},
        {"$set": doc, "$setOnInsert": {"createdAt": datetime.utcnow()}},
        upsert=True,
    )


PHASE_TO_INTENSITY = {
    "Menstrual": "Low",
    "Follicular": "Moderate",
    "Ovulation": "High",
    "Luteal": "Moderate",
}

INTENSITY_TO_DIFFICULTY = {
    "Low": ["low"],
    "Moderate": ["moderate", "low"],
    "High": ["high", "moderate"],
}

PHASE_PREFS = {
    "Menstrual": {"types": ["mobility", "yoga", "cardio", "strength"]},
    "Follicular": {"types": ["strength", "cardio", "mobility"]},
    "Ovulation": {"types": ["strength", "cardio"]},
    "Luteal": {"types": ["strength", "cardio", "mobility", "yoga"]},
}

TYPE_ROTATION = ["strength", "cardio", "strength", "mobility", "strength", "cardio", "yoga"]


def parse_week_start(s: str) -> date | None:
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except Exception:
        return None


def iso(d: date) -> str:
    return d.strftime("%Y-%m-%d")


@schedule_bp.post("/generate")
@token_required
def generate_schedule():
    data = request.get_json(silent=True) or {}
    week_start_str = data.get("weekStart")

    # If weekStart isn’t provided, default to today (client can still request a specific week)
    week_start = parse_week_start(week_start_str) if week_start_str else date.today()
    if not week_start:
        return jsonify(error="weekStart must be YYYY-MM-DD"), 400

    db = get_db()

    cycles = db["cycles"]
    cycle = cycles.find_one({"userId": request.user_id})
    if not cycle:
        return jsonify(error="No cycle data found. Please set cycle first."), 404

    cycle_day = compute_cycle_day(cycle["lastPeriodDate"])
    phase, _ = phase_for_day(cycle_day, int(cycle.get("cycleLength", 28)))

    intensity_target = PHASE_TO_INTENSITY.get(phase, "Moderate")
    allowed_difficulty = INTENSITY_TO_DIFFICULTY[intensity_target]
    allowed_types = PHASE_PREFS.get(phase, PHASE_PREFS["Luteal"])["types"]

    workouts = db["workouts"]
    schedules = db["schedules"]

    if workouts.count_documents({}) == 0:
        return jsonify(error="Workout library is empty. Seed workouts first."), 400

    days = []
    for i in range(7):
        d = week_start + timedelta(days=i)
        target_type = TYPE_ROTATION[i]

        # Query starts strict (template + difficulty + phase types), then relaxes if needed
        query = {
            "isTemplate": True,
            "difficulty": {"$in": allowed_difficulty},
            "type": {"$in": allowed_types},
        }

        if target_type in allowed_types:
            query["type"] = target_type

        pick = workouts.find_one(query)
        if not pick:
            pick = workouts.find_one(
                {
                    "isTemplate": True,
                    "difficulty": {"$in": allowed_difficulty},
                    "type": {"$in": allowed_types},
                }
            )

        if not pick:
            return jsonify(error=f"No workouts match phase preferences for phase {phase}"), 400

        days.append(
            {
                "date": iso(d),
                "workoutId": str(pick["_id"]),
                "status": "planned",
                "intensityTarget": intensity_target,
                "phase": phase,
            }
        )

    doc = {
        "userId": request.user_id,
        "weekStart": iso(week_start),
        "days": days,
        "generatedFromPhase": phase,
        "intensityTarget": intensity_target,
        "updatedAt": datetime.utcnow(),
    }

    schedules.update_one(
        {"userId": request.user_id, "weekStart": doc["weekStart"]},
        {"$set": doc},
        upsert=True,
    )

    return jsonify(message="Schedule generated", schedule=doc), 201


@schedule_bp.get("")
@token_required
def get_schedule():
    week_start = request.args.get("weekStart")
    if not week_start:
        return jsonify(error="weekStart query param is required, e.g. /schedule?weekStart=2026-02-09"), 400

    db = get_db()
    schedules = db["schedules"]

    doc = schedules.find_one({"userId": request.user_id, "weekStart": week_start})
    if not doc:
        return jsonify(error="Schedule not found for this weekStart"), 404

    doc["_id"] = str(doc["_id"])
    return jsonify(doc), 200


@schedule_bp.put("/day")
@token_required
def update_day():
    data = request.get_json(silent=True) or {}

    week_start = data.get("weekStart")
    day_date = data.get("date")
    workout_id = data.get("workoutId")
    status = data.get("status")

    if not week_start or not day_date:
        return jsonify(error="weekStart and date are required"), 400

    allowed_status = {"planned", "completed", "skipped"}
    if status and status not in allowed_status:
        return jsonify(error="status must be planned, completed, or skipped"), 400

    db = get_db()
    schedules = db["schedules"]

    doc = schedules.find_one({"userId": request.user_id, "weekStart": week_start})
    if not doc:
        return jsonify(error="Schedule not found for this weekStart"), 404

    # Update the embedded day object in Python, then write the modified array back to Mongo
    updated = False
    for d in doc.get("days", []):
        if d.get("date") == day_date:
            if workout_id:
                d["workoutId"] = workout_id
            if status:
                d["status"] = status

                # Logging is triggered only for terminal outcomes (completed/skipped)
                if status in ("completed", "skipped"):
                    upsert_workout_log(db, request.user_id, week_start, d, status)

            updated = True
            break

    if not updated:
        return jsonify(error="Day not found in schedule"), 404

    doc["updatedAt"] = datetime.utcnow()

    schedules.update_one(
        {"userId": request.user_id, "weekStart": week_start},
        {"$set": {"days": doc["days"], "updatedAt": doc["updatedAt"]}},
    )

    return jsonify(message="Day updated", day={"date": day_date}), 200


@schedule_bp.put("/reschedule")
@token_required
def reschedule():
    data = request.get_json(silent=True) or {}

    week_start = data.get("weekStart")
    from_date = data.get("fromDate")
    to_date = data.get("toDate")

    if not week_start or not from_date or not to_date:
        return jsonify(error="weekStart, fromDate, and toDate are required"), 400

    db = get_db()
    schedules = db["schedules"]

    doc = schedules.find_one({"userId": request.user_id, "weekStart": week_start})
    if not doc:
        return jsonify(error="Schedule not found for this weekStart"), 404

    from_day = None
    to_day = None
    for d in doc.get("days", []):
        if d.get("date") == from_date:
            from_day = d
        if d.get("date") == to_date:
            to_day = d

    if not from_day or not to_day:
        return jsonify(error="fromDate or toDate not found in schedule"), 404

    # Swap only the workout ids; dates remain stable so the week structure doesn’t change
    from_day["workoutId"], to_day["workoutId"] = to_day["workoutId"], from_day["workoutId"]

    doc["updatedAt"] = datetime.utcnow()

    schedules.update_one(
        {"userId": request.user_id, "weekStart": week_start},
        {"$set": {"days": doc["days"], "updatedAt": doc["updatedAt"]}},
    )

    return jsonify(message="Rescheduled (swapped)", fromDate=from_date, toDate=to_date), 200