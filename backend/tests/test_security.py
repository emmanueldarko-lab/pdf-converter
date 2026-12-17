"""Security and validation tests."""
import io

import pytest

from tests.helpers import download, make_pdf, poll_job, upload, upload_many


def test_rejects_wrong_extension(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "notes.txt", b"hello", {})
    assert response.status_code == 400
    assert "unsupported file type" in response.json()["detail"].lower()


def test_rejects_fake_pdf_signature(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "fake.pdf", b"this is not a pdf", {})
    assert response.status_code == 400


def test_rejects_empty_file(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "empty.pdf", b"", {})
    assert response.status_code == 400


def test_rejects_fake_image(client):
    response = upload(client, "/api/v1/convert/jpg-to-pdf", "photo.jpg", b"not really a jpeg", {})
    assert response.status_code == 400


def test_rejects_fake_docx(client):
    response = upload(client, "/api/v1/convert/word-to-pdf", "fake.docx", b"PK\x03\x04garbage", {})
    assert response.status_code == 400


def test_rejects_password_protected_pdf(client):
    import fitz

    document = fitz.open()
    page = document.new_page()
    page.insert_text((72, 72), "secret")
    data = document.tobytes(
        encryption=fitz.PDF_ENCRYPT_AES_256,
        user_pw="user-password",
        owner_pw="owner-password",
    )
    document.close()
    response = upload(client, "/api/v1/convert/pdf-to-word", "locked.pdf", data, {})
    assert response.status_code == 400
    assert "password" in response.json()["detail"].lower()


def test_rejects_invalid_options_json(client):
    response = client.post(
        "/api/v1/convert/pdf-to-word",
        files={"files": ("a.pdf", make_pdf(), "application/pdf")},
        data={"options": "not-json"},
    )
    assert response.status_code == 400


def test_rejects_reserved_option_keys(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "a.pdf", make_pdf(), {"_inputs": ["x"]})
    assert response.status_code == 400


def test_rejects_multiple_files_for_single_file_tool(client):
    response = upload_many(
        client,
        "/api/v1/convert/pdf-to-word",
        [("a.pdf", make_pdf()), ("b.pdf", make_pdf())],
    )
    assert response.status_code == 400


def test_download_tokens_are_required_and_tamper_proof(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "secure.pdf", make_pdf(), {})
    assert response.status_code == 202
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    url = job["download_url"]
    file_id = job["outputs"][0]["id"]

    assert client.get(f"/api/v1/download/{file_id}").status_code == 403
    token = url.split("token=", 1)[1]
    tampered = token[:-1] + ("0" if token[-1] != "0" else "1")
    assert client.get(f"/api/v1/download/{file_id}?token={tampered}").status_code == 403
    assert client.get(f"/api/v1/download/00000000-0000-0000-0000-000000000000?token={token}").status_code == 403
    assert client.delete(f"/api/v1/files/{file_id}").status_code == 403

    assert download(client, url).startswith(b"PK")
    deleted = client.delete(f"/api/v1/files/{file_id}?token={token}")
    assert deleted.status_code == 200
    assert client.get(url).status_code in {404, 410}


def test_filename_sanitization():
    from app.utils.validation import sanitize_filename

    assert sanitize_filename("../../evil.pdf") == "evil.pdf"
    assert sanitize_filename("C:\\Users\\x\\report.docx") == "report.docx"
    assert "/" not in sanitize_filename("a/b/c.pdf")
    assert sanitize_filename("") == "document"
    assert sanitize_filename("...") == "document"
    assert sanitize_filename("bad\x00name.pdf") == "badname.pdf"


def test_storage_blocks_path_traversal(tmp_path):
    from app.storage.local import LocalStorage

    storage = LocalStorage(tmp_path / "files")
    with pytest.raises(ValueError):
        storage._path("../outside.txt")
    with pytest.raises(ValueError):
        storage._path("/etc/passwd")

    storage.save("files/ok.bin", b"data")
    assert storage.exists("files/ok.bin")
    assert storage.open("files/ok.bin").read() == b"data"
    storage.delete("files/ok.bin")
    assert not storage.exists("files/ok.bin")


def test_upload_size_limit_enforced():
    from app.utils.validation import ValidationError, validate_upload

    with pytest.raises(ValidationError):
        validate_upload("small.pdf", make_pdf(), "pdf-to-word", max_bytes=10)


def test_rate_limiter_blocks_bursts():
    from app.api.deps import SlidingWindowLimiter

    limiter = SlidingWindowLimiter(limit=2, window_seconds=60)
    assert limiter.check("1.2.3.4")[0] is True
    assert limiter.check("1.2.3.4")[0] is True
    allowed, retry_after = limiter.check("1.2.3.4")
    assert allowed is False
    assert retry_after >= 1
    assert limiter.check("5.6.7.8")[0] is True
