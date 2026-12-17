"""End-to-end tests for every conversion engine."""
import io
import zipfile

from tests.helpers import (
    download,
    make_docx,
    make_jpg,
    make_pdf,
    make_pptx,
    poll_job,
    upload,
    upload_many,
)


def test_pdf_to_word(client):
    response = upload(client, "/api/v1/convert/pdf-to-word", "sample.pdf", make_pdf(2), {"mode": "text"})
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    assert data[:2] == b"PK"

    from docx import Document

    document = Document(io.BytesIO(data))
    text = "\n".join(paragraph.text for paragraph in document.paragraphs)
    assert "PDF Master" in text or "quick brown" in text


def test_pdf_to_word_page_range(client):
    response = upload(
        client,
        "/api/v1/convert/pdf-to-word",
        "range.pdf",
        make_pdf(3),
        {"mode": "text", "pages": "2"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    from docx import Document

    document = Document(io.BytesIO(data))
    text = "\n".join(paragraph.text for paragraph in document.paragraphs)
    assert "page 2" in text.lower()


def test_pdf_to_powerpoint_image_mode(client):
    response = upload(
        client,
        "/api/v1/convert/pdf-to-powerpoint",
        "slides.pdf",
        make_pdf(2),
        {"mode": "image", "slide_size": "16:9"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])

    from pptx import Presentation

    presentation = Presentation(io.BytesIO(data))
    assert len(presentation.slides) == 2


def test_pdf_to_powerpoint_editable_mode(client):
    response = upload(
        client,
        "/api/v1/convert/pdf-to-powerpoint",
        "editable.pdf",
        make_pdf(1),
        {"mode": "editable"},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])

    from pptx import Presentation

    presentation = Presentation(io.BytesIO(data))
    assert len(presentation.slides) == 1
    texts = []
    for shape in presentation.slides[0].shapes:
        if shape.has_text_frame:
            texts.append(shape.text_frame.text)
    assert any("PDF Master" in text for text in texts)


def test_word_to_pdf(client):
    response = upload(client, "/api/v1/convert/word-to-pdf", "document.docx", make_docx())
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    assert data.startswith(b"%PDF-")

    import fitz

    document = fitz.open(stream=data, filetype="pdf")
    assert document.page_count >= 1
    text = "".join(page.get_text() for page in document)
    assert "PDF Master" in text
    document.close()


def test_powerpoint_to_pdf(client):
    response = upload(client, "/api/v1/convert/powerpoint-to-pdf", "slides.pptx", make_pptx())
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])
    assert data.startswith(b"%PDF-")

    import fitz

    document = fitz.open(stream=data, filetype="pdf")
    assert document.page_count == 1
    document.close()


def test_pdf_to_jpg(client):
    response = upload(client, "/api/v1/convert/pdf-to-jpg", "images.pdf", make_pdf(2), {"dpi": 96, "quality": 80})
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    assert len(job["outputs"]) == 3  # ZIP + 2 pages

    archive_data = download(client, job["download_url"])
    with zipfile.ZipFile(io.BytesIO(archive_data)) as archive:
        names = archive.namelist()
        assert len(names) == 2
        assert archive.read(names[0])[:3] == b"\xff\xd8\xff"

    page_output = next(output for output in job["outputs"] if output["label"] == "Page 1")
    page_data = download(client, page_output["download_url"])
    assert page_data[:3] == b"\xff\xd8\xff"


def test_jpg_to_pdf(client):
    response = upload_many(
        client,
        "/api/v1/convert/jpg-to-pdf",
        [("first.jpg", make_jpg()), ("second.jpg", make_jpg(color=(200, 40, 40)))],
        {"page_size": "a4", "orientation": "auto", "margin": 10},
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"])
    assert job["status"] == "completed", job
    data = download(client, job["download_url"])

    import fitz

    document = fitz.open(stream=data, filetype="pdf")
    assert document.page_count == 2
    document.close()
