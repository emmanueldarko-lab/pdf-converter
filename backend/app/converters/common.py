"""Shared helpers for all conversion engines."""
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import fitz


class ConversionError(Exception):
    def __init__(self, message: str, code: str = "conversion_failed"):
        self.message = message
        self.code = code
        super().__init__(message)


@dataclass
class OutputFile:
    path: Path
    filename: str
    content_type: str
    label: str | None = None


@dataclass
class ConversionResult:
    outputs: list[OutputFile]
    engine: str
    note: str | None = None
    metadata: dict = field(default_factory=dict)


ProgressCallback = Callable[[int, str], None]


def noop_progress(_percent: int, _message: str) -> None:
    return None


def parse_page_ranges(spec: str | None, page_count: int) -> list[int]:
    """Parse a page selection such as '1-3,5,8-' into sorted 0-based indexes."""
    if not spec or not spec.strip() or spec.strip().lower() in {"all", "*"}:
        return list(range(page_count))

    selected: set[int] = set()
    for chunk in spec.split(","):
        part = chunk.strip()
        if not part:
            continue
        if "-" in part:
            start_str, _, end_str = part.partition("-")
            try:
                start = int(start_str) if start_str.strip() else 1
                end = int(end_str) if end_str.strip() else page_count
            except ValueError as exc:
                raise ConversionError(f"Invalid page range '{part}'. Use numbers like 1-3,5.") from exc
            if start < 1 or end > page_count or start > end:
                raise ConversionError(
                    f"Page range '{part}' is outside this document (1-{page_count})."
                )
            selected.update(range(start - 1, end))
        else:
            try:
                page = int(part)
            except ValueError as exc:
                raise ConversionError(f"Invalid page number '{part}'.") from exc
            if page < 1 or page > page_count:
                raise ConversionError(f"Page {page} does not exist (1-{page_count}).")
            selected.add(page - 1)

    if not selected:
        raise ConversionError("No valid pages were selected.")
    return sorted(selected)


def open_pdf(path: Path) -> fitz.Document:
    try:
        doc = fitz.open(path)
    except Exception as exc:
        raise ConversionError("The PDF could not be opened. It may be corrupt.") from exc
    if doc.needs_pass:
        doc.close()
        raise ConversionError("This PDF is password protected. Remove the password first.")
    if doc.page_count == 0:
        doc.close()
        raise ConversionError("The PDF has no pages.")
    return doc


def check_tesseract() -> str:
    from app.core.config import settings

    binary = settings.tesseract_binary
    if not binary:
        raise ConversionError(
            "OCR requires Tesseract OCR, which is not installed on this server. "
            "Install Tesseract and set TESSERACT_PATH, or use the standard text conversion mode.",
            code="ocr_unavailable",
        )
    return binary


def zip_files(paths: list[Path], destination: Path, arcnames: list[str] | None = None) -> Path:
    import zipfile

    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED) as archive:
        for index, path in enumerate(paths):
            arcname = arcnames[index] if arcnames and index < len(arcnames) else path.name
            archive.write(path, arcname)
    return destination
