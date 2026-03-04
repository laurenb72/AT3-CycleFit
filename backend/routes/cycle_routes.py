from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.validators import is_valid_iso_date, is_valid_cycle_length, is_valid_period_length
from models.cycle_model import build_cycle_doc
from utils.cycle_logic import compute_cycle_day, phase_for_day

cycle_bp = Blueprint("cycle", __name__, url_prefix="/cycle")


@cycle_bp.put("")
@token_required
def set_cycle():
    data = request.get_json(silent=True) or {}

    last_period_date = data.get("lastPeriodDate")
    cycle_length = data.get("cycleLength")
    period_length = data.get("periodLength")

    # Each validator protects later logic that depends on date parsing and numeric bounds
    if not is_valid_iso_date(last_period_date):
        return jsonify(error="lastPeriodDate must be YYYY-MM-DD"), 400
    if not is_valid_cycle_length(cycle_length):
        return jsonify(error="cycleLength must be an integer between 15 and 60"), 400
    if not is_valid_period_length(period_length):
        return jsonify(error="periodLength must be an integer between 2 and 10"), 400

    db = get_db()
    cycles = db["cycles"]

    # Centralised model builder keeps schema consistent across endpoints
    doc = build_cycle_doc(
        user_id=request.user_id,
        last_period_date=last_period_date,
        cycle_length=cycle_length,
        period_length=period_length,
    )

    # Upsert means one cycle record per userId (update existing or insert new)
    cycles.update_one({"userId": request.user_id}, {"$set": doc}, upsert=True)

    return jsonify(message="Cycle saved", cycle=doc), 200


@cycle_bp.get("/status")
@token_required
def cycle_status():
    db = get_db()
    cycles = db["cycles"]

    cycle = cycles.find_one({"userId": request.user_id})
    if not cycle:
        return jsonify(error="No cycle data found. Please set cycle first."), 404

    last_period_date = cycle["lastPeriodDate"]
    cycle_length = int(cycle.get("cycleLength", 28))

    # compute_cycle_day returns absolute day count since lastPeriodDate
    cycle_day = compute_cycle_day(last_period_date)

    # phase_for_day normalises day into a 1..cycle_length loop and maps to an MVP phase
    phase, normalized_day = phase_for_day(cycle_day, cycle_length)

    # Next phase is derived from a fixed ordering to drive UI messaging
    order = ["Menstrual", "Follicular", "Ovulation", "Luteal"]
    idx = order.index(phase) if phase in order else 3
    next_phase = order[(idx + 1) % len(order)]

    return (
        jsonify(
            cycleDay=normalized_day,
            phase=phase,
            nextPhase=next_phase,
            lastPeriodDate=last_period_date,
            cycleLength=cycle_length,
        ),
        200,
    )