"""Test configuration. Environment variables are set before the app is imported."""
import os
import shutil
import tempfile
from pathlib import Path

import pytest

TEST_ROOT = Path(tempfile.mkdtemp(prefix="pdfmaster-tests-"))

os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("DEBUG", "true")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-automated-tests-only")
os.environ.setdefault("DATABASE_URL", f"sqlite:///{(TEST_ROOT / 'test.db').as_posix()}")
os.environ.setdefault("STORAGE_DIR", str(TEST_ROOT / "storage"))
os.environ.setdefault("AUTO_CREATE_TABLES", "true")
os.environ.setdefault("WORKER_MODE", "thread")
os.environ.setdefault("WORKER_CONCURRENCY", "2")
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "1000")
os.environ.setdefault("AUTH_RATE_LIMIT_PER_MINUTE", "1000")
os.environ.setdefault("DAILY_FREE_CONVERSIONS", "1000")
os.environ.setdefault("FILE_TTL_MINUTES", "60")
os.environ.setdefault("MAX_UPLOAD_SIZE_MB", "25")

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client
    shutil.rmtree(TEST_ROOT, ignore_errors=True)
