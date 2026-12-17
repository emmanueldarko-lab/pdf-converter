"""PDF -> DOCX conversion using pdf2docx, with OCR and text fallbacks."""
import shutil
from pathlib import Path

import fitz

from app.converters.common import (
    ConversionError,
    ConversionResult,
    OutputFile,
    ProgressCallback,
    check_tesseract,
    noop_progress,
    open_pdf,
    parse_page_ranges,
)
from app.utils.files import output_name


def _text_fallback(pdf_path: Path, destination: Path, pages: list[int]) -> None:
    """Last-resort conversion that keeps readable text (no layout reconstruction)."""
    from docx import Document
    from docx.shared import Pt

    doc = open_pdf(pdf_path)
    word = Document()
    word.styles["Normal"].font.name = "Calibri"
    word.styles["Normal"].font.size = Pt(11)

    for index in pages:
        page = doc[index]
        text = page.get_text("text").strip()
        word.add_paragraph(text or "[This page contains no extractable text]")
        if index != pages[-1]:
            word.add_page_break()
    doc.close()
    word.save(destination)


def _ocr_conversion(pdf_path: Path, destination: Path, pages: list[int], language: str, progress: ProgressCallback) -> None:
    check_tesseract()
    try:
        import pytesseract
        from docx import Document
        from docx.shared import Pt
        from PIL import Image
        import io
    except ImportError as exc:  # pragma: no cover
        raise ConversionError("OCR dependencies are not installed on the server.", "ocr_unavailable") from exc

    from app.core.config import settings

    if settings.tesseract_binary:
        pytesseract.pytesseract.tesseract_cmd = settings.tesseract_binary

    source = open_pdf(pdf_path)
    word = Document()
    word.styles["Normal"].font.name = "Calibri"
    word.styles["Normal"].font.size = Pt(11)

    total = max(len(pages), 1)
    for position, index in enumerate(pages):
        page = source[index]
        pixmap = page.get_pixmap(dpi=300)
        image = Image.open(io.BytesIO(pixmap.tobytes("png")))
        try:
            text = pytesseract.image_to_string(image, lang=language or "eng")
        except pytesseract.TesseractNotFoundError as exc:
            source.close()
            raise ConversionError(
                "Tesseract OCR is not available on this server.", code="ocr_unavailable"
            ) from exc
        except pytesseract.TesseractError as exc:
            source.close()
            raise ConversionError(f"OCR failed: {exc}") from exc

        for block in [block.strip() for block in text.split("\n\n") if block.strip()]:
            word.add_paragraph(block)
        if position != len(pages) - 1:
            word.add_page_break()
        progress(10 + int(80 * (position + 1) / total), f"Recognising text on page {index + 1}")
    source.close()
    word.save(destination)


def convert_pdf_to_word(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source_path = files[0]
    mode = str(options.get("mode", "text")).lower()
    language = str(options.get("ocr_language", "eng"))

    pdf = open_pdf(source_path)
    page_count = pdf.page_count
    pages = parse_page_ranges(options.get("pages"), page_count)
    pdf.close()

    destination = workdir / output_name(source_path.name, "", "docx")
    progress(10, "Reading PDF structure")

    engine = "pdf2docx"
    note: str | None = None

    if mode == "ocr":
        progress(15, "Preparing OCR conversion")
        _ocr_conversion(source_path, destination, pages, language, progress)
        engine = "tesseract-ocr"
        note = "Text was recognised with OCR. Layout is rebuilt from recognised text, so complex designs may differ."
    else:
        try:
            from pdf2docx import Converter

            progress(25, "Converting text, tables and images")
            converter = Converter(str(source_path))
            try:
                if len(pages) == page_count:
                    converter.convert(str(destination))
                else:
                    converter.convert(str(destination), pages=pages)
            finally:
                converter.close()
            if not destination.exists() or destination.stat().st_size == 0:
                raise ConversionError("The converter produced an empty document.")
            note = "Layout, tables and images were reconstructed automatically. Complex PDFs may still need small manual adjustments."
        except Exception as exc:
            progress(60, "Falling back to text extraction")
            try:
                _text_fallback(source_path, destination, pages)
            except Exception:
                raise ConversionError(f"PDF to Word conversion failed: {exc}") from exc
            engine = "text-extraction"
            note = (
                "This PDF has a complex layout, so PDF Master preserved the text content instead. "
                "Images and precise positioning may not be included."
            )

    progress(90, "Finalising Word document")
    size = destination.stat().st_size
    if size == 0:
        raise ConversionError("The converted document is empty.")

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                label="Word document",
            )
        ],
        engine=engine,
        note=note,
    )
