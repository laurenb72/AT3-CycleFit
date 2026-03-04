from datetime import datetime
from flask import Blueprint, jsonify, request
from db import get_db
from utils.jwt_required import token_required

article_bp = Blueprint("articles", __name__, url_prefix="/articles")


def seed_articles_data():
    now = datetime.utcnow()
    return [
        {
            "title": "Training in the Menstrual Phase",
            "phase": "Menstrual",
            "tags": ["training", "recovery"],
            "summary": "Why low intensity and recovery-focused sessions can feel better during menstruation.",
            "content": (
                "During menstruation, many people experience lower energy, cramps, or fatigue. "
                "Low intensity strength, mobility, walking, and gentle cardio can support consistency "
                "without overloading the body. If symptoms are strong, reduce volume and prioritise rest."
            ),
            "createdAt": now,
            "updatedAt": now,
        },
        {
            "title": "Follicular Phase: Building Strength and Progression",
            "phase": "Follicular",
            "tags": ["strength", "training"],
            "summary": "Energy often rises—ideal for progressive overload and learning new skills.",
            "content": (
                "In the follicular phase, estrogen rises and many users report increased motivation and energy. "
                "This can be a good window for heavier lifts, higher volume, and learning technique. "
                "Keep recovery habits consistent and track how you feel session-to-session."
            ),
            "createdAt": now,
            "updatedAt": now,
        },
        {
            "title": "Ovulation: High Intensity With Smart Recovery",
            "phase": "Ovulation",
            "tags": ["hiit", "performance"],
            "summary": "If you feel your best here, it can be a strong time for intensity—without overdoing it.",
            "content": (
                "Ovulation is often associated with peak energy for some users. High intensity sessions can work well, "
                "but listen to your body and manage fatigue. Warm up thoroughly and avoid pushing through pain."
            ),
            "createdAt": now,
            "updatedAt": now,
        },
        {
            "title": "Luteal Phase: Managing Fatigue and Cravings",
            "phase": "Luteal",
            "tags": ["nutrition", "recovery", "training"],
            "summary": "Strategies to stay consistent when energy dips and symptoms increase.",
            "content": (
                "In the luteal phase, progesterone rises and some users experience fatigue, mood changes, and cravings. "
                "Moderate intensity sessions, steady cardio, technique-focused strength work, and mobility can help. "
                "Prioritise sleep, hydration, and balanced meals to support training."
            ),
            "createdAt": now,
            "updatedAt": now,
        },
        {
            "title": "Understanding Cycle Phases (Beginner Guide)",
            "phase": "All",
            "tags": ["education", "basics"],
            "summary": "A simple explanation of the menstrual cycle phases and what they mean for training.",
            "content": (
                "The cycle is commonly described in four phases: Menstrual, Follicular, Ovulation, and Luteal. "
                "Everyone responds differently—your app logs help identify patterns that are true for you."
            ),
            "createdAt": now,
            "updatedAt": now,
        },
    ]


@article_bp.post("/seed")
@token_required
def seed_articles():
    db = get_db()
    articles = db["articles"]

    # Using a count check prevents duplicate template inserts across dev runs
    if articles.count_documents({}) > 0:
        return jsonify(message="Articles already exist, seed skipped."), 200

    data = seed_articles_data()
    articles.insert_many(data)

    return jsonify(message="Seeded articles", count=len(data)), 201


@article_bp.get("")
@token_required
def list_articles():
    phase = request.args.get("phase")
    tag = request.args.get("tag")
    q = request.args.get("q")

    # Query dict is built incrementally based on optional filters
    query = {}

    # Phase filter: selecting a phase includes both that phase and the generic "All"
    if phase and phase != "All":
        query["phase"] = {"$in": [phase, "All"]}
    elif phase == "All":
        pass

    # Tags are stored as an array; matching "tags": <value> checks membership
    if tag:
        query["tags"] = tag

    # Regex search uses case-insensitive "i" option across multiple fields
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"summary": {"$regex": q, "$options": "i"}},
            {"content": {"$regex": q, "$options": "i"}},
        ]

    db = get_db()
    articles = db["articles"]

    # Projection keeps list payload small; sort newest-first by createdAt
    items = list(
        articles.find(
            query,
            {"_id": 1, "title": 1, "phase": 1, "tags": 1, "summary": 1},
        ).sort("createdAt", -1)
    )

    # BSON ObjectId is not JSON serialisable, so convert to string for the client
    for a in items:
        a["_id"] = str(a["_id"])

    return jsonify(items=items, count=len(items)), 200


@article_bp.get("/<id>")
@token_required
def article_detail(id):
    db = get_db()
    articles = db["articles"]

    try:
        from bson import ObjectId
        doc = articles.find_one({"_id": ObjectId(id)})
    except Exception:
        # Invalid ObjectId format should be treated as a bad request (client-side error)
        return jsonify(error="Invalid article id"), 400

    if not doc:
        return jsonify(error="Article not found"), 404

    doc["_id"] = str(doc["_id"])
    return jsonify(doc), 200