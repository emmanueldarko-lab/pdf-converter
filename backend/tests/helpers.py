"""Shared helpers for the test suite."""
import io
import json
import time

from fastapi.testclient import TestClient


def make_pdf(pages: int = 1, text: str = "PDF Master test document") -> bytes:
    import fitz

    document = fitz.open()
    for index in range(pages):
        page = document.new_page()
        page.insert_text((72, 72), f"{text} - page {index + 1}", fontsize=14)
        page.insert_text((72, 110), "The quick brown fox jumps over the lazy dog.", fontsize=11)
    data = document.tobytes()
    document.close()
    return data


def make_docx() -> bytes:
    from docx import Document

    document = Document()
    document.add_heading("PDF Master Test", level=1)
    document.add_paragraph("This is a generated Word document for automated testing.")
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def make_pptx() -> bytes:
    from pptx import Presentation
    from pptx.util import Inches

    presentation = Presentation()
    slide = presentation.slides.add_slide(presentation.slide_layouts[6])
    box = slide.shapes.add_textbox(Inches(1), Inches(1), Inches(6), Inches(2))
    box.text_frame.text = "PDF Master test slide"
    buffer = io.BytesIO()
    presentation.save(buffer)
    return buffer.getvalue()


def make_jpg(color=(30, 90, 200), size=(800, 600)) -> bytes:
    from PIL import Image

    image = Image.new("RGB", size, color)
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=90)
    return buffer.getvalue()


def poll_job(client: TestClient, job_id: str, timeout: float = 90.0, headers=None) -> dict:
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        response = client.get(f"/api/v1/jobs/{job_id}", headers=headers or {})
        assert response.status_code == 200, response.text
        last = response.json()
        if last["status"] in {"completed", "failed"}:
            return last
        time.sleep(0.25)
    raise AssertionError(f"Job did not finish in time. Last status: {last}")


def upload(
    client: TestClient,
    path: str,
    filename: str,
    content: bytes,
    options: dict | None = None,
    headers=None,
):
    return client.post(
        path,
        files={"files": (filename, content, "application/octet-stream")},
        data={"options": json.dumps(options or {})},
        headers=headers or {},
    )


def upload_many(client: TestClient, path: str, files: list[tuple[str, bytes]], options: dict | None = None):
    return client.post(
        path,
        files=[("files", (name, content, "application/octet-stream")) for name, content in files],
        data={"options": json.dumps(options or {})},
    )


def download(client: TestClient, url: str) -> bytes:
    response = client.get(url)
    assert response.status_code == 200, response.text
    return response.content
