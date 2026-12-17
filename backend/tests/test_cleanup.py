"""Cleanup policy tests: expired documents must be deleted."""
from datetime import timedelta

from tests.helpers import make_pdf, poll_job, upload


def test_expired_outputs_are_deleted(client):
    from app.core.database import SessionLocal
    from app.models import ConversionJob, StoredFile
    from app.services.cleanup import cleanup_once
    from app.storage.factory import get_storage
    from app.utils.time import utcnow

    response = upload(client, "/api/v1/convert/pdf-to-word", "expire.pdf", make_pdf(1), {})
    assert response.status_code == 202
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    file_id = job["outputs"][0]["id"]
    url = job["download_url"]

    db = SessionLocal()
    try:
        record = db.get(StoredFile, file_id)
        key = record.storage_key
        record.expires_at = utcnow() - timedelta(minutes=1)
        db.commit()
    finally:
        db.close()

    assert get_storage().exists(key)

    result = cleanup_once()
    assert result["files"] >= 1

    response = client.get(url)
    assert response.status_code in {404, 410}

    db = SessionLocal()
    try:
        assert db.get(StoredFile, file_id) is None
        remaining = db.get(ConversionJob, job["id"])
        assert remaining is not None  # history metadata is kept, file content is gone
    finally:
        db.close()
    assert not get_storage().exists(key)


def test_stale_processing_jobs_are_failed(client):
    import json
    import uuid

    from app.core.database import SessionLocal
    from app.models import ConversionJob
    from app.services.cleanup import cleanup_once
    from app.utils.time import expires_in, utcnow

    job_id = str(uuid.uuid4())
    db = SessionLocal()
    try:
        db.add(
            ConversionJob(
                id=job_id,
                tool="pdf-to-word",
                status="processing",
                options_json=json.dumps({"_inputs": []}),
                input_filename="stale.pdf",
                input_size=100,
                expires_at=expires_in(60),
                updated_at=utcnow() - timedelta(hours=3),
            )
        )
        db.commit()
    finally:
        db.close()

    cleanup_once()

    db = SessionLocal()
    try:
        record = db.get(ConversionJob, job_id)
        assert record is not None
        assert record.status == "failed"
    finally:
        db.close()
