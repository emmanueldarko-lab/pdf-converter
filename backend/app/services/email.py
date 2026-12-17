"""Transactional email. Falls back to structured logging when SMTP is not configured."""
import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("pdfmaster.email")


def send_email(to: str, subject: str, text_body: str, html_body: str | None = None) -> bool:
    if not settings.smtp_host:
        logger.info("SMTP not configured. Email to %s: %s\n%s", to, subject, text_body)
        return False

    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = to
    message["Subject"] = subject
    message.set_content(text_body)
    if html_body:
        message.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=20) as server:
            if settings.smtp_use_tls:
                server.starttls()
            if settings.smtp_username and settings.smtp_password:
                server.login(settings.smtp_username, settings.smtp_password)
            server.send_message(message)
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to)
        return False


def send_verification_email(email: str, token: str) -> bool:
    link = f"{settings.frontend_url}/verify-email?token={token}"
    return send_email(
        email,
        "Verify your PDF Master account",
        f"Welcome to PDF Master.\n\nVerify your email address:\n{link}\n\n"
        "This link expires in 24 hours. If you did not create an account, ignore this email.",
        f"<p>Welcome to PDF Master.</p><p><a href=\"{link}\">Verify your email address</a></p>"
        "<p>This link expires in 24 hours.</p>",
    )


def send_password_reset_email(email: str, token: str) -> bool:
    link = f"{settings.frontend_url}/reset-password?token={token}"
    return send_email(
        email,
        "Reset your PDF Master password",
        f"Reset your password using this link:\n{link}\n\n"
        "This link expires in 60 minutes. If you did not request a reset, ignore this email.",
        f"<p><a href=\"{link}\">Reset your password</a></p><p>This link expires in 60 minutes.</p>",
    )
