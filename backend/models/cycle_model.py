from datetime import datetime


def build_cycle_doc(user_id: str, last_period_date: str, cycle_length: int, period_length: int):
    # Centralised document builder keeps the cycles collection schema consistent
    return {
        "userId": user_id,
        # Stored as ISO string (YYYY-MM-DD) to keep API payloads simple and predictable
        "lastPeriodDate": last_period_date,
        # Stored as integers so cycle logic can normalise day numbers safely
        "cycleLength": cycle_length,
        "periodLength": period_length,
        # Timestamp is set server-side to reflect the latest saved state
        "updatedAt": datetime.utcnow(),
    }