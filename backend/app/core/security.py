"""Password hashing, JWT access tokens and signed download tokens."""
import hashlib
import hmac
import secrets
import time
from datetime import timedelta

import bcrypt
import jwt

from app.core.config import settings
from app.utils.time import utcnow


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def create_access_token(user_id: int, email: str) -> tuple[str, int]:
    expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    expires_at = utcnow() + expires_delta
    payload = {
        "sub": str(user_id),
        "email": email,
        "type": "access",
        "iat": int(time.time()),
        "exp": expires_at,
    }
    token = jwt.encode(payload, settings.secret_key, algorithm="HS256")
    return token, int(expires_delta.total_seconds())


def decode_access_token(token: str) -> dict | None:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    if payload.get("type") != "access":
        return None
    return payload


def generate_opaque_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def hash_ip(ip: str | None) -> str:
    value = (ip or "unknown").encode("utf-8")
    return hmac.new(settings.secret_key.encode("utf-8"), value, hashlib.sha256).hexdigest()[:40]


def create_download_token(file_id: str, expires_at_epoch: int | None = None) -> str:
    exp = expires_at_epoch or int(time.time()) + settings.download_token_expire_minutes * 60
    message = f"{file_id}:{exp}".encode("utf-8")
    signature = hmac.new(settings.secret_key.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return f"{exp}.{signature}"


def verify_download_token(file_id: str, token: str) -> bool:
    try:
        exp_str, signature = token.split(".", 1)
        exp = int(exp_str)
    except (ValueError, AttributeError):
        return False
    if exp < int(time.time()):
        return False
    expected = create_download_token(file_id, exp)
    return hmac.compare_digest(expected, token)


def constant_time_compare(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
