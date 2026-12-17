"""Subscription plans and Stripe billing endpoints."""
import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import settings
from app.models import SubscriptionPlan, User
from app.services import billing

router = APIRouter(tags=["Plans & Billing"])
logger = logging.getLogger("pdfmaster.billing")


class PlanOut(BaseModel):
    code: str
    name: str
    description: str | None
    price_cents: int
    currency: str
    interval: str
    features: list[str]
    max_upload_mb: int
    daily_limit: int


class CheckoutRequest(BaseModel):
    plan_code: str = "pro"


@router.get("/plans", response_model=list[PlanOut])
def list_plans(db: Session = Depends(get_db)):
    plans = (
        db.query(SubscriptionPlan)
        .filter(SubscriptionPlan.is_active.is_(True))
        .order_by(SubscriptionPlan.sort_order)
        .all()
    )
    result = []
    for plan in plans:
        try:
            features = json.loads(plan.features_json or "[]")
        except json.JSONDecodeError:
            features = []
        result.append(
            PlanOut(
                code=plan.code,
                name=plan.name,
                description=plan.description,
                price_cents=plan.price_cents,
                currency=plan.currency,
                interval=plan.interval,
                features=features,
                max_upload_mb=plan.max_upload_mb,
                daily_limit=plan.daily_limit,
            )
        )
    return result


@router.post("/billing/checkout")
def create_checkout(
    payload: CheckoutRequest,
    user: User = Depends(get_current_user),
):
    if user.plan == "pro":
        raise HTTPException(status_code=400, detail="Your account already has the Pro plan.")
    try:
        url = billing.create_checkout_session(user, payload.plan_code)
    except billing.BillingNotConfigured as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=exc.message,
        ) from exc
    except billing.BillingError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {"checkout_url": url}


@router.post("/billing/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="Billing webhooks are not configured.")
    payload = await request.body()
    signature = request.headers.get("stripe-signature")
    if not billing.verify_stripe_signature(payload, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")
    try:
        event = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Invalid webhook payload.") from exc
    billing.handle_webhook_event(db, event)
    return {"received": True}
