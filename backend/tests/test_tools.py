"""End-to-end tests for PDF utility tools."""
import io
import zipfile

import fitz
import pytest
from pypdf import PdfReader

from tests.helpers import download, make_pdf, poll_job, upload, upload_many


def _pdf_page_count(data: bytes) -> int:
    document = fitz.open(stream=data, filetype="pdf")
    count = document.page_count
    document.close()
    return count


def test_merge_pdf(client):
    response = upload_many(
        client,
        "/api/v1/tools/merge-pdf",
        [("one.pdf", make_pdf(1)), ("two.pdf", make_pdf(2))],
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    assert _pdf_page_count(download(client, job["download_url"])) == 3


def test_merge_requires_two_files(client):
    response = upload(client, "/api/v1/tools/merge-pdf", "one.pdf", make_pdf(1))
    assert response.status_code == 400


def test_split_pdf_ranges(client):
    response = upload(
        client,
        "/api/v1/tools/split-pdf",
        "split.pdf",
        make_pdf(3),
        {"mode": "ranges", "ranges": "1-2,3"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    archive = download(client, job["download_url"])
    with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
        names = zipped.namelist()
        assert len(names) == 2
        counts = sorted(_pdf_page_count(zipped.read(name)) for name in names)
        assert counts == [1, 2]


def test_split_every_page(client):
    response = upload(
        client,
        "/api/v1/tools/split-pdf",
        "every.pdf",
        make_pdf(2),
        {"mode": "all"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    assert len(job["outputs"]) == 3  # zip + 2 pdfs


def test_compress_pdf(client):
    response = upload(client, "/api/v1/tools/compress-pdf", "large.pdf", make_pdf(2), {"level": "medium"})
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    assert data.startswith(b"%PDF-")
    assert len(data) <= job["input_size"]
    assert job["note"]


def test_rotate_pdf(client):
    response = upload(client, "/api/v1/tools/rotate-pdf", "rotate.pdf", make_pdf(2), {"angle": 90})
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    document = fitz.open(stream=data, filetype="pdf")
    assert all(page.rotation == 90 for page in document)
    document.close()


def test_protect_pdf(client):
    response = upload(
        client,
        "/api/v1/tools/protect-pdf",
        "secret.pdf",
        make_pdf(1),
        {"password": "strong-password-123"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])

    reader = PdfReader(io.BytesIO(data))
    assert reader.is_encrypted
    assert reader.decrypt("strong-password-123") > 0
    assert len(reader.pages) == 1


def test_protect_pdf_rejects_short_password(client):
    response = upload(client, "/api/v1/tools/protect-pdf", "secret.pdf", make_pdf(1), {"password": "123"})
    assert response.status_code == 202
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "failed"
    assert "at least 6" in job["error"]


def test_extract_pages(client):
    response = upload(
        client,
        "/api/v1/tools/extract-pages",
        "extract.pdf",
        make_pdf(3),
        {"pages": "2"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    assert _pdf_page_count(data) == 1


def test_invalid_page_range(client):
    response = upload(
        client,
        "/api/v1/tools/extract-pages",
        "extract.pdf",
        make_pdf(2),
        {"pages": "9"},
    )
    assert response.status_code == 202
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "failed"
    assert "does not exist" in job["error"]
