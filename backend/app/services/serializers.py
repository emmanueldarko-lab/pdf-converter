"""Serialise database rows into API responses."""
from app.core.config import settings
from app.core.security import create_download_token
from app.models import ConversionJob
from app.schemas.jobs import JobOut, OutputFileOut


def build_download_url(file_id: str) -> str:
    token = create_download_token(file_id)
    return f"{settings.api_prefix}/download/{file_id}?token={token}"


def job_to_out(job: ConversionJob) -> JobOut:
    outputs = [
        OutputFileOut(
            id=record.id,
            filename=record.filename,
            size=record.size,
            content_type=record.content_type,
            label=record.label,
            download_url=build_download_url(record.id),
            expires_at=record.expires_at,
        )
        for record in sorted(job.outputs, key=lambda item: item.sort_order)
    ]
    return JobOut(
        id=job.id,
        tool=job.tool,
        status=job.status,
        progress=job.progress,
        message=job.message,
        error=job.error,
        input_filename=job.input_filename,
        input_size=job.input_size,
        input_count=job.input_count,
        output_size=job.output_size,
        engine=job.engine,
        note=job.note,
        created_at=job.created_at,
        completed_at=job.completed_at,
        expires_at=job.expires_at,
        outputs=outputs,
        download_url=outputs[0].download_url if outputs else None,
    )
