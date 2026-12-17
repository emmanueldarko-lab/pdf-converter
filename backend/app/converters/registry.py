"""Conversion registry mapping public tool names to converter functions."""
from app.converters.common import ConversionResult, ProgressCallback
from app.converters.jpg_to_pdf import convert_jpg_to_pdf
from app.converters.office_to_pdf import convert_office_to_pdf
from app.converters.pdf_ops import (
    compress_pdf,
    extract_pages,
    merge_pdfs,
    protect_pdf,
    rotate_pdf,
    split_pdf,
)
from app.converters.pdf_to_jpg import convert_pdf_to_jpg
from app.converters.pdf_to_pptx import convert_pdf_to_pptx
from app.converters.pdf_to_word import convert_pdf_to_word

CONVERTERS: dict = {
    "pdf-to-word": convert_pdf_to_word,
    "pdf-to-powerpoint": convert_pdf_to_pptx,
    "word-to-pdf": convert_office_to_pdf,
    "powerpoint-to-pdf": convert_office_to_pdf,
    "pdf-to-jpg": convert_pdf_to_jpg,
    "jpg-to-pdf": convert_jpg_to_pdf,
    "merge-pdf": merge_pdfs,
    "split-pdf": split_pdf,
    "compress-pdf": compress_pdf,
    "rotate-pdf": rotate_pdf,
    "protect-pdf": protect_pdf,
    "extract-pdf-pages": extract_pages,
}

__all__ = ["CONVERTERS", "ConversionResult", "ProgressCallback"]
