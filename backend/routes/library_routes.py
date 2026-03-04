from datetime import datetime
from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required

library_bp = Blueprint("library", __name__, url_prefix="/workouts")


def seed_workouts():
    # These templates are stored once and reused when generating weekly schedules
    return [
        {
            "name": "Menstrual Gentle Mobility Reset",
            "type": "mobility",
            "difficulty": "low",
            "duration": 20,
            "equipment": ["mat"],
            "tags": ["menstrual", "recovery", "hips", "back"],
            "instructions": [
                "Goal: reduce stiffness and promote circulation (keep effort very light).",
                "Warm-up (2 mins): slow nasal breathing + shoulder rolls.",
                "Cat–cow: 8 slow reps (match breath).",
                "Hip circles: 30s each direction per side.",
                "World’s greatest stretch: 45s per side.",
                "Hamstring stretch: 45s per side.",
                "Glute stretch (figure-4): 45s per side.",
                "Cooldown (2 mins): child’s pose + deep breathing.",
            ],
        },
        {
            "name": "Low Impact Strength (Full Body)",
            "type": "strength",
            "difficulty": "low",
            "duration": 30,
            "equipment": ["mat"],
            "tags": ["menstrual", "low-impact", "full-body"],
            "instructions": [
                "Warm-up (5 mins): marching in place + arm circles + bodyweight good-mornings.",
                "Circuit (2–3 rounds, rest 60s between rounds):",
                "1) Sit-to-stand (chair squat): 10 reps",
                "2) Glute bridges: 12 reps",
                "3) Incline push-ups (hands on desk): 8 reps",
                "4) Dead bug: 8 per side",
                "Cooldown (5 mins): quad stretch + chest opener + gentle twist.",
            ],
        },
        {
            "name": "Gentle Yoga Flow (Relax & Release)",
            "type": "yoga",
            "difficulty": "low",
            "duration": 25,
            "equipment": ["mat"],
            "tags": ["menstrual", "yoga", "cramps", "relaxation"],
            "instructions": [
                "Warm-up: 2 mins seated breathing (inhale 4, exhale 6).",
                "Cat–cow: 1 min.",
                "Thread the needle: 45s each side.",
                "Low lunge: 45s each side (keep it gentle).",
                "Pigeon pose (or figure-4 on back): 60s each side.",
                "Supine twist: 60s each side.",
                "Savasana: 3–5 mins.",
            ],
        },
        {
            "name": "LISS Walk + Stretch",
            "type": "cardio",
            "difficulty": "low",
            "duration": 40,
            "equipment": [],
            "tags": ["menstrual", "low", "recovery", "walk"],
            "instructions": [
                "Walk at an easy conversational pace (RPE 3–4/10) for 30 mins.",
                "Cooldown stretch (10 mins): calves, quads, hips, chest opener.",
                "Tip: if cramps are present, keep stride shorter and pace gentler.",
            ],
        },
        {
            "name": "Follicular Strength Builder (Lower Body)",
            "type": "strength",
            "difficulty": "moderate",
            "duration": 40,
            "equipment": ["dumbbells"],
            "tags": ["follicular", "strength", "lower-body"],
            "instructions": [
                "Warm-up (6 mins): brisk walk + hip hinges + bodyweight squats.",
                "Main sets (rest 60–90s):",
                "1) Goblet squat — 3 sets x 10 reps",
                "2) Romanian deadlift — 3 x 10 reps (slow 3s lowering)",
                "3) Reverse lunge — 3 x 8 reps per side",
                "4) Calf raises — 3 x 12 reps",
                "Finisher: 2 rounds of 30s wall sit + 30s rest.",
                "Cooldown (4 mins): hip flexor + hamstring stretches.",
            ],
        },
        {
            "name": "Follicular Strength Builder (Upper Body)",
            "type": "strength",
            "difficulty": "moderate",
            "duration": 35,
            "equipment": ["dumbbells"],
            "tags": ["follicular", "strength", "upper-body"],
            "instructions": [
                "Warm-up (5 mins): arm circles + band pull-aparts (or towel pulls) + light pressing.",
                "Main sets (rest 60s):",
                "1) Dumbbell floor press — 3 x 10",
                "2) One-arm row — 3 x 10 per side",
                "3) Shoulder press — 3 x 8",
                "4) Lateral raise — 2 x 12",
                "Core: plank — 3 x 30–45s.",
                "Cooldown: chest stretch + upper back stretch.",
            ],
        },
        {
            "name": "Cardio Tempo Session (Performance)",
            "type": "cardio",
            "difficulty": "high",
            "duration": 30,
            "equipment": [],
            "tags": ["follicular", "cardio", "tempo"],
            "instructions": [
                "Warm-up: 5 mins easy pace.",
                "Main set: 15 mins at ‘comfortably hard’ pace (RPE 7/10).",
                "Recovery: 5 mins easy pace.",
                "Cooldown: 5 mins easy + light stretching.",
            ],
        },
        {
            "name": "Ovulation Power HIIT (Low Equipment)",
            "type": "cardio",
            "difficulty": "high",
            "duration": 20,
            "equipment": [],
            "tags": ["ovulation", "hiit", "power"],
            "instructions": [
                "Warm-up (4 mins): jumping jacks (low impact optional) + dynamic lunges.",
                "Intervals (10 rounds): 30s work / 30s rest",
                "Rotate: high knees / squat to reach / mountain climbers / fast feet (repeat).",
                "Cooldown (4 mins): walk + calf/quad stretch.",
                "Safety: keep form strict — stop if dizziness/pain.",
            ],
        },
        {
            "name": "Ovulation Strength Peak (Full Body)",
            "type": "strength",
            "difficulty": "high",
            "duration": 45,
            "equipment": ["dumbbells"],
            "tags": ["ovulation", "strength", "full-body", "peak"],
            "instructions": [
                "Warm-up (7 mins): light cardio + hip hinges + push-up prep.",
                "Strength (rest 90s):",
                "1) Squat variation — 4 x 6–8",
                "2) Row variation — 4 x 8",
                "3) Press variation — 3 x 6–8",
                "4) RDL — 3 x 8",
                "Finisher: 3 rounds of 8 burpees (or step-backs) + 60s rest.",
                "Cooldown: stretch + breathing.",
            ],
        },
        {
            "name": "Luteal Steady Cardio + Mobility",
            "type": "cardio",
            "difficulty": "moderate",
            "duration": 40,
            "equipment": [],
            "tags": ["luteal", "steady", "mobility"],
            "instructions": [
                "Warm-up: 5 mins easy walk.",
                "Main: 25 mins steady pace (RPE 5–6/10).",
                "Cooldown: 5 mins easy.",
                "Mobility (5 mins): hip flexor stretch + thoracic rotations + hamstring stretch.",
            ],
        },
        {
            "name": "Luteal Technique Strength (Full Body)",
            "type": "strength",
            "difficulty": "moderate",
            "duration": 35,
            "equipment": ["dumbbells", "mat"],
            "tags": ["luteal", "technique", "strength"],
            "instructions": [
                "Goal: quality reps, leave 2–3 reps in reserve (RPE 6/10).",
                "Warm-up (5 mins): bodyweight squat + hinge + band/towel row warm-up.",
                "Main (rest 60–90s):",
                "1) Split squat — 3 x 8 per side",
                "2) Dumbbell row — 3 x 10",
                "3) Push-up (incline ok) — 3 x 8",
                "4) Glute bridge — 3 x 12",
                "Cooldown: 4 mins gentle stretching.",
            ],
        },
    ]


@library_bp.post("/seed")
@token_required
def seed():
    db = get_db()
    workouts = db["workouts"]

    # Seeding is idempotent: skip if any workouts already exist
    if workouts.count_documents({}) > 0:
        return jsonify(message="Workouts already exist, seed skipped."), 200

    docs = seed_workouts()
    now = datetime.utcnow()

    # createdAt + isTemplate are used by schedule generation and list views
    for d in docs:
        d["createdAt"] = now
        d["isTemplate"] = True

    result = workouts.insert_many(docs)
    return jsonify(message="Seeded workouts", inserted=len(result.inserted_ids)), 201


@library_bp.get("")
@token_required
def list_workouts():
    db = get_db()
    workouts = db["workouts"]

    q = {}
    wtype = request.args.get("type")
    difficulty = request.args.get("difficulty")
    duration_max = request.args.get("durationMax")

    # Each query param adds a Mongo filter; missing params simply don’t constrain results
    if wtype:
        q["type"] = wtype
    if difficulty:
        q["difficulty"] = difficulty
    if duration_max:
        try:
            q["duration"] = {"$lte": int(duration_max)}
        except ValueError:
            return jsonify(error="durationMax must be an integer"), 400

    # List view omits instructions to reduce payload size and improve UI performance
    items = list(workouts.find(q, {"instructions": 0}))
    for it in items:
        it["_id"] = str(it["_id"])
    return jsonify(items=items, count=len(items)), 200


@library_bp.get("/<workout_id>")
@token_required
def get_workout(workout_id):
    from bson import ObjectId

    db = get_db()
    workouts = db["workouts"]

    try:
        doc = workouts.find_one({"_id": ObjectId(workout_id)})
    except Exception:
        # If the id cannot be parsed into ObjectId, it’s not a valid Mongo document key
        return jsonify(error="Invalid workout id"), 400

    if not doc:
        return jsonify(error="Workout not found"), 404

    doc["_id"] = str(doc["_id"])
    return jsonify(doc), 200