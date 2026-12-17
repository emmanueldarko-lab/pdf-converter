"""Health and capability reporting."""
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import settings
from app.storage.factory import get_storage

router = APIRouter(tags=["Health"])


@router.get("/health")
def health(db: Session = Depends(get_db)):
    database_ok = True
    database_error = None
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:  # pragma: no cover
        database_ok = False
        database_error = str(exc)

    storage_ok = True
    try:
        get_storage()
    except Exception:  # pragma: no cover
        storage_ok = False

    return {
        "status": "ok" if database_ok and storage_ok else "degraded",
        "app": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "database": {"ok": database_ok, "error": database_error, "dialect": settings.database_url.split(":")[0]},
        "storage": {"ok": storage_ok, "backend": settings.storage_backend},
        "worker": {"mode": settings.worker_mode},
        "features": {
            "libreoffice": bool(settings.libreoffice_binary),
            "tesseract_ocr": bool(settings.tesseract_binary),
            "stripe": bool(settings.stripe_secret_key),
            "smtp": bool(settings.smtp_host),
        },
        "limits": {
            "max_upload_mb": settings.max_upload_size_mb,
            "premium_max_upload_mb": settings.premium_max_upload_size_mb,
            "max_pdf_pages": settings.max_pdf_pages,
            "file_ttl_minutes": settings.file_ttl_minutes,
        },
    }
