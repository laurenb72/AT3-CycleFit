from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.cycle_logic import compute_cycle_day, phase_for_day

workout_bp = Blueprint("workouts", __name__, url_prefix="/workouts")


PHASE_INTENSITY = {
    "Menstrual": "Low",
    "Follicular": "Moderate/High",
    "Ovulation": "High",
    "Luteal": "Moderate/Low",
}

WORKOUTS = {
    "Low": {"name": "Low Impact Strength", "duration": 30},
    "Moderate/High": {"name": "Progressive Strength", "duration": 45},
    "High": {"name": "HIIT + Strength Combo", "duration": 35},
    "Moderate/Low": {"name": "Steady Cardio + Mobility", "duration": 40},
}


@workout_bp.get("/recommendation")
@token_required
def recommendation():
    db = get_db()
    cycles = db["cycles"]

    cycle = cycles.find_one({"userId": request.user_id})
    if not cycle:
        return jsonify(error="No cycle data found. Please set cycle first."), 404

    # Phase is computed from lastPeriodDate and then mapped to an intensity band
    cycle_day = compute_cycle_day(cycle["lastPeriodDate"])
    phase, _ = phase_for_day(cycle_day, int(cycle.get("cycleLength", 28)))

    intensity = PHASE_INTENSITY.get(phase, "Moderate/Low")
    workout = WORKOUTS.get(intensity, WORKOUTS["Moderate/Low"])

    return jsonify(phase=phase, recommendedIntensity=intensity, recommendedWorkout=workout), 200