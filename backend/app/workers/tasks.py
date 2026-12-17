from app.workers.celery_app import celery_app


@celery_app.task(name="pdfmaster.process_conversion", bind=True, max_retries=0)
def process_conversion(self, job_id: str) -> str:  # pragma: no cover - requires broker
    from app.services.job_service import run_job

    run_job(job_id)
    return job_id
