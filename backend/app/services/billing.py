"""Stripe checkout integration. Inactive until STRIPE_SECRET_KEY is configured."""
import hashlib
import hmac
import logging
import time

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import User

logger = logging.getLogger("pdfmaster.billing")


class BillingNotConfigured(Exception):
    message = (
        "Online payments are not configured on this deployment yet. "
        "Please contact support to upgrade your account."
    )


class BillingError(Exception):
    pass


def create_checkout_session(user: User, plan_code: str) -> str:
    if plan_code != "pro":
        raise BillingError("Only the Pro plan can be purchased online.")
    if not settings.stripe_secret_key or not settings.stripe_price_pro_monthly:
        raise BillingNotConfigured()

    payload = {
        "mode": "subscription",
        "line_items[0][price]": settings.stripe_price_pro_monthly,
        "line_items[0][quantity]": "1",
        "success_url": f"{settings.frontend_url}/dashboard?billing=success",
        "cancel_url": f"{settings.frontend_url}/pricing?billing=cancelled",
        "client_reference_id": str(user.id),
        "customer_email": user.email,
        "metadata[user_id]": str(user.id),
        "allow_promotion_codes": "true",
    }
    try:
        response = httpx.post(
            "https://api.stripe.com/v1/checkout/sessions",
            data=payload,
            auth=(settings.stripe_secret_key, ""),
            timeout=30,
        )
    except httpx.HTTPError as exc:
        raise BillingError("Could not reach the payment provider. Please try again.") from exc

    if response.status_code >= 400:
        logger.error("Stripe checkout error: %s", response.text[:500])
        raise BillingError("The payment provider rejected this request. Please try again later.")

    url = response.json().get("url")
    if not url:
        raise BillingError("The payment provider did not return a checkout URL.")
    return url


def verify_stripe_signature(payload: bytes, signature_header: str | None) -> bool:
    if not settings.stripe_webhook_secret:
        return False
    if not signature_header:
        return False
    try:
        parts = dict(item.split("=", 1) for item in signature_header.split(","))
        timestamp = int(parts["t"])
        signature = parts["v1"]
    except (KeyError, ValueError):
        return False
    if abs(time.time() - timestamp) > 300:
        return False
    signed_payload = f"{timestamp}.{payload.decode('utf-8')}".encode("utf-8")
    expected = hmac.new(
        settings.stripe_webhook_secret.encode("utf-8"), signed_payload, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def handle_webhook_event(db: Session, event: dict) -> None:
    event_type = event.get("type")
    data = event.get("data", {}).get("object", {})

    if event_type == "checkout.session.completed":
        reference = data.get("client_reference_id") or data.get("metadata", {}).get("user_id")
        if not reference:
            return
        try:
            user_id = int(reference)
        except (TypeError, ValueError):
            return
        user = db.get(User, user_id)
        if user:
            user.plan = "pro"
            user.stripe_customer_id = data.get("customer")
            db.commit()
            logger.info("User %s upgraded to Pro", user_id)

    elif event_type in {"customer.subscription.deleted", "customer.subscription.canceled"}:
        customer_id = data.get("customer")
        if not customer_id:
            return
        user = db.query(User).filter(User.stripe_customer_id == customer_id).one_or_none()
        if user:
            user.plan = "free"
            db.commit()
            logger.info("User %s downgraded to Free", user.id)
