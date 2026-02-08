from datetime import datetime

def build_cycle_doc(user_id: str, last_period_date: str, cycle_length: int, period_length: int):
    return {
        "userId": user_id,
        "lastPeriodDate": last_period_date, 
        "cycleLength": cycle_length,
        "periodLength": period_length,
        "updatedAt": datetime.utcnow(),
    }
