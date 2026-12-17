"""Timezone helpers. All timestamps are stored as naive UTC."""
from datetime import datetime, timedelta, timezone


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def utcnow_aware() -> datetime:
    return datetime.now(timezone.utc)


def expires_in(minutes: int) -> datetime:
    return utcnow() + timedelta(minutes=minutes)


def is_expired(value: datetime | None) -> bool:
    if value is None:
        return False
    return value < utcnow()
