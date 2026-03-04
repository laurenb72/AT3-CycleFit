from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required
from utils.validators import is_valid_iso_date

progress_bp = Blueprint("progress", __name__, url_prefix="/progress")


def parse_range_args():
    from_str = request.args.get("from")
    to_str = request.args.get("to")

    # Range validation is reused by multiple endpoints to keep behaviour consistent
    if not is_valid_iso_date(from_str) or not is_valid_iso_date(to_str):
        return None, None, (jsonify(error="from and to must be YYYY-MM-DD"), 400)

    return from_str, to_str, None


@progress_bp.get("/summary")
@token_required
def summary():
    from_str, to_str, err = parse_range_args()
    if err:
        return err

    db = get_db()

    # Query is inclusive on both ends, using ISO string dates for lexicographic ordering
    workout_logs = list(
        db["workout_logs"].find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        )
    )

    completed = sum(1 for w in workout_logs if w.get("status") == "completed")
    skipped = sum(1 for w in workout_logs if w.get("status") == "skipped")
    total = completed + skipped
    completion_rate = (completed / total) if total > 0 else 0.0

    # Intensity counts are derived from log fields set when schedule days are completed/skipped
    by_intensity = {"Low": 0, "Moderate": 0, "High": 0}
    for w in workout_logs:
        it = w.get("intensityTarget")
        if it in by_intensity:
            by_intensity[it] += 1

    symptom_logs = list(
        db["symptom_logs"].find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        )
    )

    # Energy values are averaged only if numeric; missing values are ignored
    energies = [
        s.get("energy")
        for s in symptom_logs
        if isinstance(s.get("energy"), (int, float))
    ]
    avg_energy = round(sum(energies) / len(energies), 2) if energies else None

    # Symptom frequency is computed by counting string labels across all logs in range
    counts = {}
    for s in symptom_logs:
        for sym in (s.get("symptoms") or []):
            counts[sym] = counts.get(sym, 0) + 1

    top_symptoms = sorted(
        [{"symptom": k, "count": v} for k, v in counts.items()],
        key=lambda x: x["count"],
        reverse=True,
    )[:10]

    return (
        jsonify(
            workoutsCompleted=completed,
            workoutsSkipped=skipped,
            completionRate=round(completion_rate, 2),
            byIntensity=by_intensity,
            avgEnergy=avg_energy,
            topSymptoms=top_symptoms,
        ),
        200,
    )


@progress_bp.get("/timeseries")
@token_required
def timeseries():
    from_str, to_str, err = parse_range_args()
    if err:
        return err

    db = get_db()

    symptom_logs = list(
        db["symptom_logs"].find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        )
    )

    # Build a date-indexed map so later merging is O(1) per date
    symptom_by_date = {}
    for s in symptom_logs:
        symptom_by_date[s["date"]] = {"energy": s.get("energy"), "mood": s.get("mood")}

    workout_logs = list(
        db["workout_logs"].find(
            {"userId": request.user_id, "date": {"$gte": from_str, "$lte": to_str}},
            {"_id": 0},
        )
    )

    completed_by_date = {}
    for w in workout_logs:
        if w.get("status") == "completed":
            d = w.get("date")
            completed_by_date[d] = completed_by_date.get(d, 0) + 1

    # Only emit points for dates that actually have either symptom or workout data
    all_dates = sorted(
        set(list(symptom_by_date.keys()) + list(completed_by_date.keys()))
    )

    points = []
    for d in all_dates:
        points.append(
            {
                "date": d,
                "energy": symptom_by_date.get(d, {}).get("energy"),
                "mood": symptom_by_date.get(d, {}).get("mood"),
                "workoutsCompleted": completed_by_date.get(d, 0),
            }
        )

    return jsonify(items=points, count=len(points)), 200