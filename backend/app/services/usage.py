"""Daily usage tracking for freemium limits."""
from datetime import date

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import UsageRecord, User
from app.utils.time import utcnow


class UsageLimitExceeded(Exception):
    def __init__(self, limit: int):
        self.limit = limit
        self.message = (
            f"You have reached the daily limit of {limit} conversions on your current plan. "
            "Please try again tomorrow or upgrade for higher limits."
        )
        super().__init__(self.message)


def usage_identifier(user: User | None, ip_hash: str | None) -> str:
    if user is not None:
        return f"user:{user.id}"
    return f"ip:{ip_hash or 'unknown'}"


def daily_limit_for(user: User | None) -> int:
    if user is not None and user.plan == "pro":
        return settings.daily_premium_conversions
    return settings.daily_free_conversions


def get_usage(db: Session, identifier: str) -> int:
    today = utcnow().date()
    record = (
        db.query(UsageRecord)
        .filter(UsageRecord.identifier == identifier, UsageRecord.usage_date == today)
        .one_or_none()
    )
    return record.count if record else 0


def check_limit(db: Session, user: User | None, ip_hash: str | None) -> str:
    identifier = usage_identifier(user, ip_hash)
    limit = daily_limit_for(user)
    if get_usage(db, identifier) >= limit:
        raise UsageLimitExceeded(limit)
    return identifier


def increment_usage(db: Session, identifier: str) -> None:
    today: date = utcnow().date()
    record = (
        db.query(UsageRecord)
        .filter(UsageRecord.identifier == identifier, UsageRecord.usage_date == today)
        .one_or_none()
    )
    if record is None:
        record = UsageRecord(identifier=identifier, usage_date=today, count=1)
        db.add(record)
        try:
            db.commit()
            return
        except IntegrityError:
            db.rollback()
            record = (
                db.query(UsageRecord)
                .filter(UsageRecord.identifier == identifier, UsageRecord.usage_date == today)
                .one_or_none()
            )
    if record is not None:
        record.count += 1
        db.commit()
