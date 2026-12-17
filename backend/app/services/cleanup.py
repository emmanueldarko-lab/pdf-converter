"""Automatic cleanup of expired documents and stale jobs."""
import asyncio
import logging
import shutil
from datetime import timedelta

from app.core.config import settings
from app.core.database import SessionLocal
from app.models import ConversionJob, StoredFile
from app.storage.factory import get_storage
from app.utils.time import utcnow

logger = logging.getLogger("pdfmaster.cleanup")


def cleanup_once() -> dict[str, int]:
    now = utcnow()
    removed_files = 0
    timed_out = 0
    removed_jobs = 0

    db = SessionLocal()
    storage = get_storage()
    try:
        expired = db.query(StoredFile).filter(StoredFile.expires_at < now).all()
        for record in expired:
            try:
                storage.delete(record.storage_key)
            except Exception:
                logger.warning("Could not delete storage object %s", record.storage_key)
            db.delete(record)
            removed_files += 1

        timeout = timedelta(seconds=max(settings.conversion_timeout_seconds * 2, 600))
        stale = (
            db.query(ConversionJob)
            .filter(ConversionJob.status == "processing", ConversionJob.updated_at < now - timeout)
            .all()
        )
        for job in stale:
            job.status = "failed"
            job.error = "Processing timed out. Please try again with a smaller document."
            job.message = "Conversion failed"
            job.completed_at = now
            timed_out += 1

        cutoff = now - timedelta(days=settings.history_retention_days)
        old_jobs = db.query(ConversionJob).filter(ConversionJob.created_at < cutoff).all()
        for job in old_jobs:
            for output in job.outputs:
                try:
                    storage.delete(output.storage_key)
                except Exception:
                    pass
            db.delete(job)
            removed_jobs += 1

        db.commit()
    finally:
        db.close()

    tmp_root = settings.storage_path / "tmp" / "jobs"
    if tmp_root.exists():
        cutoff_ts = now.timestamp() - 24 * 3600
        for child in tmp_root.iterdir():
            try:
                if child.is_dir() and child.stat().st_mtime < cutoff_ts:
                    shutil.rmtree(child, ignore_errors=True)
            except OSError:
                continue

    if removed_files or timed_out or removed_jobs:
        logger.info(
            "Cleanup: %s files, %s stale jobs, %s old job records",
            removed_files,
            timed_out,
            removed_jobs,
        )
    return {"files": removed_files, "timed_out": timed_out, "jobs": removed_jobs}


async def cleanup_loop() -> None:
    while True:
        await asyncio.sleep(300)
        try:
            await asyncio.to_thread(cleanup_once)
        except Exception:  # pragma: no cover - background safety
            logger.exception("Cleanup cycle failed")
