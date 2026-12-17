"""Job creation and execution pipeline."""
import json
import logging
import shutil
import uuid
from pathlib import Path

from sqlalchemy.orm import Session

from app.converters.common import ConversionError, ConversionResult, ProgressCallback
from app.converters.registry import CONVERTERS
from app.core.config import settings
from app.core.database import SessionLocal
from app.models import ConversionJob, StoredFile, User
from app.storage.factory import get_storage
from app.utils.time import expires_in, utcnow

logger = logging.getLogger("pdfmaster.jobs")


def job_workdir(job_id: str) -> Path:
    return settings.storage_path / "tmp" / "jobs" / job_id


def create_job(
    db: Session,
    tool: str,
    uploads: list[tuple[str, bytes]],
    options: dict,
    user: User | None,
    ip_hash: str | None,
) -> ConversionJob:
    if tool not in CONVERTERS:
        raise ValueError("Unknown tool")

    job_id = str(uuid.uuid4())
    workdir = job_workdir(job_id)
    inputs_dir = workdir / "inputs"
    inputs_dir.mkdir(parents=True, exist_ok=True)

    input_names: list[str] = []
    used_names: set[str] = set()
    total_size = 0
    try:
        for safe_name, content in uploads:
            name = safe_name
            if name in used_names:
                stem = Path(name).stem
                suffix = Path(name).suffix
                counter = 2
                while f"{stem}_{counter}{suffix}" in used_names:
                    counter += 1
                name = f"{stem}_{counter}{suffix}"
            used_names.add(name)
            (inputs_dir / name).write_bytes(content)
            input_names.append(name)
            total_size += len(content)
    except OSError as exc:
        shutil.rmtree(workdir, ignore_errors=True)
        raise RuntimeError("Could not store the uploaded files.") from exc

    internal_options = dict(options)
    internal_options["_inputs"] = input_names

    job = ConversionJob(
        id=job_id,
        user_id=user.id if user else None,
        tool=tool,
        status="queued",
        progress=0,
        message="Queued for processing",
        options_json=json.dumps(internal_options),
        input_filename=input_names[0] if input_names else "document",
        input_size=total_size,
        input_count=len(input_names),
        ip_hash=ip_hash,
        expires_at=expires_in(settings.file_ttl_minutes),
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    from app.workers.runner import enqueue

    enqueue(job_id)
    return job


def _save_outputs(job: ConversionJob, result: ConversionResult) -> int:
    storage = get_storage()
    db = SessionLocal()
    total = 0
    try:
        for order, output in enumerate(result.outputs):
            data = output.path.read_bytes()
            extension = output.path.suffix.lstrip(".") or "bin"
            key = f"files/{job.id}/{uuid.uuid4().hex}.{extension}"
            storage.save(key, data)
            record = StoredFile(
                id=str(uuid.uuid4()),
                job_id=job.id,
                storage_key=key,
                filename=output.filename,
                content_type=output.content_type,
                size=len(data),
                label=output.label,
                sort_order=order,
                expires_at=job.expires_at,
            )
            db.add(record)
            total += len(data)
        db.commit()
    finally:
        db.close()
    return total


def run_job(job_id: str) -> None:
    """Execute a conversion job. Safe to call from a thread or a Celery worker."""
    db = SessionLocal()
    workdir = job_workdir(job_id)
    try:
        job = db.get(ConversionJob, job_id)
        if job is None:
            return
        if job.status not in {"queued", "processing"}:
            return

        job.status = "processing"
        job.progress = 3
        job.message = "Validating files"
        job.updated_at = utcnow()
        db.commit()

        options = json.loads(job.options_json or "{}")
        input_names = options.pop("_inputs", [])
        input_paths = [workdir / "inputs" / name for name in input_names]
        missing = [path.name for path in input_paths if not path.exists()]
        if missing:
            raise ConversionError("The uploaded file is no longer available. Please upload it again.")

        converter = CONVERTERS[job.tool]

        last_commit = {"progress": -10}

        def progress(percent: int, message: str) -> None:
            percent = max(0, min(int(percent), 99))
            if percent - last_commit["progress"] < 2 and percent < 99:
                return
            last_commit["progress"] = percent
            try:
                job.progress = percent
                job.message = message[:250]
                job.updated_at = utcnow()
                db.commit()
            except Exception:  # pragma: no cover - progress must never kill a job
                db.rollback()

        progress(5, "Starting conversion")
        result = converter(input_paths, options, workdir, progress)

        job.progress = 95
        job.message = "Storing results"
        job.updated_at = utcnow()
        db.commit()

        total_size = _save_outputs(job, result)

        job.status = "completed"
        job.progress = 100
        job.message = "Conversion complete"
        job.output_size = total_size
        job.engine = result.engine
        job.note = result.note
        job.completed_at = utcnow()
        job.updated_at = utcnow()
        db.commit()
    except ConversionError as exc:
        logger.warning("Job %s failed: %s", job_id, exc.message)
        job = db.get(ConversionJob, job_id)
        if job is not None:
            job.status = "failed"
            job.error = exc.message
            job.message = "Conversion failed"
            job.completed_at = utcnow()
            job.updated_at = utcnow()
            db.commit()
    except Exception:
        logger.exception("Unexpected error in job %s", job_id)
        job = db.get(ConversionJob, job_id)
        if job is not None:
            job.status = "failed"
            job.error = (
                "An unexpected error occurred while converting this document. "
                "Please try again or use a different file."
            )
            job.message = "Conversion failed"
            job.completed_at = utcnow()
            job.updated_at = utcnow()
            db.commit()
    finally:
        db.close()
        shutil.rmtree(workdir, ignore_errors=True)
