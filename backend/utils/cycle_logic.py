from datetime import datetime, date, timedelta

PHASES = [
    ("Menstrual", 1, 5),
    ("Follicular", 6, 13),
    ("Ovulation", 14, 16),
    ("Luteal", 17, 28),
]


def compute_cycle_day(last_period_date_str: str, today: date | None = None) -> int:
    # Parse stored ISO date string into a date object, then compute day offset (+1 for day-1 indexing)
    last = datetime.strptime(last_period_date_str, "%Y-%m-%d").date()
    today = today or date.today()
    return (today - last).days + 1


def phase_for_day(cycle_day: int, cycle_length: int = 28):
    # Normalise any integer into a repeating 1..cycle_length cycle window
    if cycle_day <= 0:
        cycle_day = 1
    day = ((cycle_day - 1) % cycle_length) + 1

    # MVP logic uses fixed boundaries even if user cycle length differs from 28
    for name, start, end in PHASES:
        if start <= day <= end:
            return name, day

    # If day falls outside defined ranges, treat it as luteal for safety/default behaviour
    return "Luteal", day