from datetime import datetime


def build_symptom_log_doc(user_id: str, date_str: str, symptoms, mood, energy, sleep_hours, notes):
    now = datetime.utcnow()

    # Casting happens here so the stored data types are stable (helps charts/analytics)
    energy_value = int(energy) if energy is not None else None
    sleep_value = float(sleep_hours) if sleep_hours is not None else None

    return {
        "userId": user_id,
        # Date is stored as ISO string (YYYY-MM-DD) so range queries sort correctly
        "date": date_str,
        # symptoms is always persisted as a list to avoid client-side null checks
        "symptoms": symptoms or [],
        "mood": mood,
        "energy": energy_value,
        "sleepHours": sleep_value,
        # Notes default to empty string so UI rendering is consistent
        "notes": notes or "",
        "updatedAt": now,
    }