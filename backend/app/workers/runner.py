"""Dispatch conversion jobs to Celery or the in-process thread pool."""
from concurrent.futures import ThreadPoolExecutor

from app.core.config import settings

_executor: ThreadPoolExecutor | None = None


def _get_executor() -> ThreadPoolExecutor:
    global _executor
    if _executor is None:
        _executor = ThreadPoolExecutor(
            max_workers=max(settings.worker_concurrency, 1),
            thread_name_prefix="pdfmaster-job",
        )
    return _executor


def enqueue(job_id: str) -> None:
    if settings.worker_mode == "celery" and (settings.celery_broker_url or settings.redis_url):
        from app.workers.tasks import process_conversion

        process_conversion.delay(job_id)
        return

    def _run() -> None:
        from app.services.job_service import run_job

        run_job(job_id)

    _get_executor().submit(_run)


def shutdown_executor() -> None:
    global _executor
    if _executor is not None:
        _executor.shutdown(wait=False, cancel_futures=False)
        _executor = None
