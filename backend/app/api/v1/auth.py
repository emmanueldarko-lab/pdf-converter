"""Authentication endpoints: registration, login, password reset, email verification."""
import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import SlidingWindowLimiter, get_client_ip, get_current_user, get_optional_user
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import AuthToken, User
from app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    TokenActionResponse,
    TokenResponse,
    UpdateProfileRequest,
    UserOut,
    VerifyEmailRequest,
)
from app.services.email import send_password_reset_email, send_verification_email
from app.utils.time import expires_in, utcnow

router = APIRouter(prefix="/auth", tags=["Authentication"])
logger = logging.getLogger("pdfmaster.auth")

auth_limiter = SlidingWindowLimiter(limit=settings.auth_rate_limit_per_minute, window_seconds=60)


def _limit(request: Request) -> None:
    allowed, retry_after = auth_limiter.check(get_client_ip(request))
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Please wait a minute and try again.",
            headers={"Retry-After": str(retry_after)},
        )


def _issue_token(db: Session, user: User, purpose: str, minutes: int) -> str:
    raw = generate_opaque_token()
    record = AuthToken(
        user_id=user.id,
        token_hash=hash_token(raw),
        purpose=purpose,
        expires_at=expires_in(minutes),
    )
    db.add(record)
    db.commit()
    return raw


def _consume_token(db: Session, raw_token: str, purpose: str) -> AuthToken:
    record = (
        db.query(AuthToken)
        .filter(
            AuthToken.token_hash == hash_token(raw_token),
            AuthToken.purpose == purpose,
            AuthToken.used_at.is_(None),
        )
        .one_or_none()
    )
    if record is None or record.expires_at < utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This link is invalid or has expired. Please request a new one.",
        )
    return record


def _token_response(user: User) -> TokenResponse:
    token, expires_in_seconds = create_access_token(user.id, user.email)
    return TokenResponse(
        access_token=token,
        expires_in=expires_in_seconds,
        user=UserOut.model_validate(user),
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _: None = Depends(_limit),
):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=(payload.full_name or "").strip() or None,
        plan="free",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = _issue_token(db, user, "verify_email", 24 * 60)
    background.add_task(send_verification_email, user.email, token)
    return _token_response(user)


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
    _: None = Depends(_limit),
):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been disabled.")
    return _token_response(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.patch("/me", response_model=UserOut)
def update_profile(
    payload: UpdateProfileRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.full_name = (payload.full_name or "").strip() or None
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Your current password is incorrect.")
    user.password_hash = hash_password(payload.new_password)
    db.add(user)
    db.commit()
    return MessageResponse(message="Password updated successfully.")


@router.post("/forgot-password", response_model=TokenActionResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _: None = Depends(_limit),
):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).one_or_none()
    dev_token = None
    if user is not None:
        token = _issue_token(db, user, "reset_password", 60)
        background.add_task(send_password_reset_email, user.email, token)
        if settings.debug and not settings.is_production:
            dev_token = token
    return TokenActionResponse(
        message="If an account exists for that email, a password reset link has been sent.",
        dev_token=dev_token,
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    record = _consume_token(db, payload.token, "reset_password")
    user = db.get(User, record.user_id)
    if user is None:
        raise HTTPException(status_code=400, detail="This reset link is no longer valid.")
    user.password_hash = hash_password(payload.new_password)
    record.used_at = utcnow()
    db.query(AuthToken).filter(
        AuthToken.user_id == user.id,
        AuthToken.purpose == "reset_password",
        AuthToken.used_at.is_(None),
    ).update({"used_at": utcnow()})
    db.add(user)
    db.add(record)
    db.commit()
    return MessageResponse(message="Your password has been reset. You can now sign in.")


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    record = _consume_token(db, payload.token, "verify_email")
    user = db.get(User, record.user_id)
    if user is None:
        raise HTTPException(status_code=400, detail="This verification link is no longer valid.")
    user.is_verified = True
    record.used_at = utcnow()
    db.add(user)
    db.add(record)
    db.commit()
    return MessageResponse(message="Email verified successfully.")


@router.post("/resend-verification", response_model=TokenActionResponse)
def resend_verification(
    background: BackgroundTasks,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.is_verified:
        return TokenActionResponse(message="Your email is already verified.")
    token = _issue_token(db, user, "verify_email", 24 * 60)
    background.add_task(send_verification_email, user.email, token)
    dev_token = token if settings.debug and not settings.is_production else None
    return TokenActionResponse(message="Verification email sent.", dev_token=dev_token)
