import re
from datetime import datetime

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def is_valid_email(email: str) -> bool:
    return bool(email and EMAIL_REGEX.match(email))


def is_valid_password(password: str) -> bool:
    # Password policy enforces basic complexity for MVP security
    if not password or len(password) < 8:
        return False
    has_upper = any(c.isupper() for c in password)
    has_lower = any(c.islower() for c in password)
    has_digit = any(c.isdigit() for c in password)
    return has_upper and has_lower and has_digit


def is_valid_iso_date(date_str: str) -> bool:
    try:
        datetime.strptime(date_str, "%Y-%m-%d")
        return True
    except Exception:
        return False


def is_valid_cycle_length(n: int) -> bool:
    return isinstance(n, int) and 15 <= n <= 60


def is_valid_period_length(n: int) -> bool:
    return isinstance(n, int) and 2 <= n <= 10


def is_valid_energy(val) -> bool:
    try:
        v = int(val)
        return 1 <= v <= 5
    except Exception:
        return False


def is_valid_sleep_hours(val) -> bool:
    try:
        v = float(val)
        return 0 <= v <= 24
    except Exception:
        return False


def is_valid_mood(val: str) -> bool:
    return val in {"good", "okay", "low"}


def is_valid_symptoms_list(symptoms) -> bool:
    # None means "no symptoms selected" which is a valid state
    if symptoms is None:
        return True
    if not isinstance(symptoms, list):
        return False
    return all(isinstance(s, str) and 1 <= len(s) <= 40 for s in symptoms)