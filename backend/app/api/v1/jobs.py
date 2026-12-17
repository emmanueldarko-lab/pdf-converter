"""Job status, history, downloads and statistics."""
from datetime import datetime
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db, get_optional_user
from app.core.security import verify_download_token
from app.models import ConversionJob, StoredFile, User
from app.schemas.auth import MessageResponse
from app.schemas.jobs import JobListOut, JobOut, StatsOut
from app.services.serializers import job_to_out
from app.storage.factory import get_storage
from app.utils.time import utcnow

router = APIRouter(tags=["Jobs & Downloads"])


def _get_owned_job(db: Session, job_id: str, user: User | None) -> ConversionJob:
    job = db.get(ConversionJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.user_id is not None and (user is None or user.id != job.user_id):
        raise HTTPException(status_code=404, detail="Job not found.")
    return job


@router.get("/jobs/{job_id}", response_model=JobOut)
def get_job(
    job_id: str,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    return job_to_out(_get_owned_job(db, job_id, user))


@router.get("/jobs", response_model=JobListOut)
def list_jobs(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(ConversionJob).filter(ConversionJob.user_id == user.id)
    total = query.count()
    jobs = (
        query.order_by(ConversionJob.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return JobListOut(
        items=[job_to_out(job) for job in jobs],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.delete("/jobs/{job_id}", response_model=MessageResponse)
def delete_job(
    job_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    job = _get_owned_job(db, job_id, user)
    storage = get_storage()
    for output in job.outputs:
        storage.delete(output.storage_key)
    db.delete(job)
    db.commit()
    return MessageResponse(message="Conversion and its files were deleted.")


@router.get("/download/{file_id}")
def download_file(file_id: str, token: str | None = None, db: Session = Depends(get_db)):
    if not token or not verify_download_token(file_id, token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This download link is invalid or has expired.",
        )
    record = db.get(StoredFile, file_id)
    if record is None:
        raise HTTPException(status_code=404, detail="File not found.")
    if record.expires_at < utcnow():
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="This file has been deleted. Converted files are kept temporarily for privacy.",
        )

    try:
        handle = get_storage().open(record.storage_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=410, detail="This file is no longer available.") from exc

    def stream():
        try:
            while True:
                chunk = handle.read(64 * 1024)
                if not chunk:
                    break
                yield chunk
        finally:
            handle.close()

    ascii_name = record.filename.encode("ascii", "ignore").decode("ascii") or "download"
    disposition = f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(record.filename)}"
    headers = {
        "Content-Disposition": disposition,
        "Content-Length": str(record.size),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
    }
    return StreamingResponse(stream(), media_type=record.content_type, headers=headers)


@router.delete("/files/{file_id}", response_model=MessageResponse)
def delete_file(file_id: str, token: str | None = None, db: Session = Depends(get_db)):
    if not token or not verify_download_token(file_id, token):
        raise HTTPException(status_code=403, detail="Invalid or expired file token.")
    record = db.get(StoredFile, file_id)
    if record is None:
        raise HTTPException(status_code=404, detail="File not found.")
    get_storage().delete(record.storage_key)
    db.delete(record)
    db.commit()
    return MessageResponse(message="File deleted.")


@router.get("/stats", response_model=StatsOut)
def stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    base = db.query(ConversionJob).filter(ConversionJob.user_id == user.id)
    total = base.count()
    now = utcnow()
    month_start = datetime(now.year, now.month, 1)
    this_month = base.filter(ConversionJob.created_at >= month_start).count()
    successful = base.filter(ConversionJob.status == "completed").count()
    failed = base.filter(ConversionJob.status == "failed").count()

    tool_rows = (
        db.query(ConversionJob.tool, func.count(ConversionJob.id))
        .filter(ConversionJob.user_id == user.id)
        .group_by(ConversionJob.tool)
        .all()
    )
    storage_bytes = (
        db.query(func.coalesce(func.sum(StoredFile.size), 0))
        .join(ConversionJob, StoredFile.job_id == ConversionJob.id)
        .filter(ConversionJob.user_id == user.id)
        .scalar()
        or 0
    )
    recent = (
        base.order_by(ConversionJob.created_at.desc())
        .limit(5)
        .all()
    )
    return StatsOut(
        total_conversions=total,
        conversions_this_month=this_month,
        successful=successful,
        failed=failed,
        by_tool={tool: count for tool, count in tool_rows},
        storage_bytes=int(storage_bytes),
        recent=[job_to_out(job) for job in recent],
    )
