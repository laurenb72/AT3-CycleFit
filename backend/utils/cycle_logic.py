from datetime import datetime, date, timedelta

PHASES = [
    ("Menstrual", 1, 5),
    ("Follicular", 6, 13),
    ("Ovulation", 14, 16),
    ("Luteal", 17, 28),
]

def compute_cycle_day(last_period_date_str: str, today: date | None = None) -> int:
    last = datetime.strptime(last_period_date_str, "%Y-%m-%d").date()
    today = today or date.today()
    return (today - last).days + 1

def phase_for_day(cycle_day: int, cycle_length: int = 28):
    # map cycle_day into a 1..cycle_length loop
    if cycle_day <= 0:
        cycle_day = 1
    day = ((cycle_day - 1) % cycle_length) + 1

    # if cycle_length differs from 28, we keep the same boundaries for MVP
    for name, start, end in PHASES:
        if start <= day <= end:
            return name, day
    return "Luteal", day  # fallback
