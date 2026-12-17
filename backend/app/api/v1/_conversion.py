"""Shared upload handling for all conversion endpoints."""
import json

from fastapi import HTTPException, Request, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_client_ip
from app.core.config import settings
from app.core.security import hash_ip
from app.models import User
from app.schemas.jobs import JobOut
from app.services.job_service import create_job
from app.services.serializers import job_to_out
from app.services.usage import UsageLimitExceeded, check_limit, increment_usage
from app.utils.validation import TOOL_RULES, ValidationError, validate_upload


async def _read_limited(upload: UploadFile, max_bytes: int) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds the maximum upload size of {max_bytes // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


def _parse_options(raw: str) -> dict:
    if not raw or not raw.strip():
        return {}
    if len(raw) > 20000:
        raise HTTPException(status_code=400, detail="Conversion settings are too large.")
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Conversion settings are not valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise HTTPException(status_code=400, detail="Conversion settings must be an object.")
    for key in parsed:
        if str(key).startswith("_"):
            raise HTTPException(status_code=400, detail="Reserved conversion setting.")
    return parsed


async def handle_conversion(
    tool: str,
    files: list[UploadFile],
    options_raw: str,
    request: Request,
    db: Session,
    user: User | None,
) -> JobOut:
    rules = TOOL_RULES.get(tool)
    if rules is None:
        raise HTTPException(status_code=404, detail="Unknown conversion tool.")

    if not files:
        raise HTTPException(status_code=400, detail="Please upload at least one file.")
    if len(files) > settings.max_files_per_request:
        raise HTTPException(
            status_code=400,
            detail=f"You can upload a maximum of {settings.max_files_per_request} files at once.",
        )
    if not rules.multiple and len(files) != 1:
        raise HTTPException(status_code=400, detail="This tool accepts a single file.")
    if len(files) < rules.min_files:
        raise HTTPException(
            status_code=400,
            detail=f"Please upload at least {rules.min_files} files for this tool.",
        )

    is_pro = user is not None and user.plan == "pro"
    per_file_limit = settings.premium_max_upload_bytes if is_pro else settings.max_upload_bytes
    total_limit = min(per_file_limit * 4, 200 * 1024 * 1024)

    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > total_limit + 2 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="The combined upload is too large. Please reduce the number or size of files.",
        )

    options = _parse_options(options_raw)
    ip_hash = hash_ip(get_client_ip(request))

    try:
        identifier = check_limit(db, user, ip_hash)
    except UsageLimitExceeded as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=exc.message,
        ) from exc

    uploads: list[tuple[str, bytes]] = []
    total = 0
    for upload in files:
        content = await _read_limited(upload, per_file_limit)
        total += len(content)
        if total > total_limit:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="The combined upload is too large. Please reduce the number or size of files.",
            )
        try:
            safe_name, _extension = validate_upload(upload.filename or "document", content, tool, per_file_limit)
        except ValidationError as exc:
            raise HTTPException(status_code=400, detail=exc.message) from exc
        uploads.append((safe_name, content))

    try:
        job = create_job(db, tool, uploads, options, user, ip_hash)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    increment_usage(db, identifier)
    return job_to_out(job)
