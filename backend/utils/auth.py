import os
import datetime as dt
import bcrypt
import jwt
from dotenv import load_dotenv

load_dotenv()


def hash_password(password: str) -> str:
    # bcrypt.gensalt() embeds the cost factor and random salt into the stored hash
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    # bcrypt.checkpw recomputes and compares safely (resists timing attacks)
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def create_jwt(user_id: str) -> str:
    secret = os.getenv("JWT_SECRET", "dev_secret")
    expires_minutes = int(os.getenv("JWT_EXPIRES_MINUTES", "60"))

    # sub = subject (user id), exp = expiry, iat = issued at
    payload = {
        "sub": user_id,
        "exp": dt.datetime.utcnow() + dt.timedelta(minutes=expires_minutes),
        "iat": dt.datetime.utcnow(),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_jwt(token: str):
    secret = os.getenv("JWT_SECRET", "dev_secret")
    # jwt.decode validates signature and exp automatically (raises on failure)
    return jwt.decode(token, secret, algorithms=["HS256"])