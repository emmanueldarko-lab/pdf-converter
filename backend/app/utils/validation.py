"""Filename sanitisation and file-signature validation."""
import re
import unicodedata
import zipfile
from dataclasses import dataclass
from pathlib import Path

import fitz  # PyMuPDF

from app.core.config import settings


class ValidationError(Exception):
    """Raised when an uploaded file fails validation."""

    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


@dataclass(frozen=True)
class ToolRules:
    extensions: tuple[str, ...]
    kind: str  # pdf | docx | pptx | image | mixed
    multiple: bool = False
    min_files: int = 1


TOOL_RULES: dict[str, ToolRules] = {
    "pdf-to-word": ToolRules((".pdf",), "pdf"),
    "pdf-to-powerpoint": ToolRules((".pdf",), "pdf"),
    "word-to-pdf": ToolRules((".docx",), "docx"),
    "powerpoint-to-pdf": ToolRules((".pptx",), "pptx"),
    "pdf-to-jpg": ToolRules((".pdf",), "pdf"),
    "jpg-to-pdf": ToolRules((".jpg", ".jpeg", ".png", ".webp"), "image", multiple=True),
    "merge-pdf": ToolRules((".pdf",), "pdf", multiple=True, min_files=2),
    "split-pdf": ToolRules((".pdf",), "pdf"),
    "compress-pdf": ToolRules((".pdf",), "pdf"),
    "rotate-pdf": ToolRules((".pdf",), "pdf"),
    "protect-pdf": ToolRules((".pdf",), "pdf"),
    "extract-pdf-pages": ToolRules((".pdf",), "pdf"),
}

IMAGE_SIGNATURES = {
    ".jpg": [b"\xff\xd8\xff"],
    ".jpeg": [b"\xff\xd8\xff"],
    ".png": [b"\x89PNG\r\n\x1a\n"],
    ".webp": [b"RIFF"],
}


def sanitize_filename(filename: str | None, fallback: str = "document") -> str:
    """Strip directories, control characters and dangerous characters from a user filename."""
    if not filename:
        return fallback
    name = filename.replace("\\", "/").split("/")[-1]
    name = unicodedata.normalize("NFKC", name)
    name = re.sub(r"[\x00-\x1f\x7f]", "", name)
    name = re.sub(r'[<>:"/\\|?*]', "_", name)
    name = name.strip(" .")
    if not name:
        return fallback
    stem, dot, suffix = name.rpartition(".")
    if not dot:
        stem, suffix = name, ""
    stem = stem[:100] or fallback
    suffix = suffix[:10].lower()
    return f"{stem}.{suffix}" if suffix else stem


def extension_of(filename: str) -> str:
    return Path(filename).suffix.lower()


def _check_signature(content: bytes, ext: str, kind: str) -> None:
    if kind == "pdf":
        if not content.lstrip()[:5].startswith(b"%PDF-"):
            raise ValidationError("The uploaded file is not a valid PDF document.")
        return

    if kind == "image":
        signatures = IMAGE_SIGNATURES.get(ext)
        if signatures and not any(content.startswith(sig) for sig in signatures):
            raise ValidationError("The uploaded image is not a valid JPG, PNG or WebP file.")
        return

    if kind in {"docx", "pptx"}:
        if not content.startswith(b"PK\x03\x04"):
            raise ValidationError(f"The uploaded file is not a valid {ext[1:].upper()} document.")
        return


def _check_ooxml(content: bytes, ext: str) -> None:
    import io

    required = "word/document.xml" if ext == ".docx" else "ppt/presentation.xml"
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            names = set(archive.namelist())
    except zipfile.BadZipFile as exc:
        raise ValidationError("The uploaded Office file is corrupt or unreadable.") from exc
    if required not in names:
        raise ValidationError(
            f"The uploaded file does not look like a real {ext[1:].upper()} document. "
            "Legacy .doc/.ppt files are not supported - please save as .docx/.pptx first."
        )
    for name in names:
        if name.endswith((".exe", ".dll", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".scr", ".msi")):
            raise ValidationError("The uploaded Office file contains executable content and was rejected.")


def inspect_pdf(content: bytes, max_pages: int | None = None) -> int:
    """Validate a PDF and return its page count."""
    try:
        with fitz.open(stream=content, filetype="pdf") as doc:
            if doc.needs_pass:
                raise ValidationError("This PDF is password protected. Remove the password first, then try again.")
            if doc.page_count == 0:
                raise ValidationError("The PDF has no pages.")
            limit = max_pages or settings.max_pdf_pages
            if doc.page_count > limit:
                raise ValidationError(f"This PDF has {doc.page_count} pages. The limit is {limit} pages.")
            return doc.page_count
    except ValidationError:
        raise
    except Exception as exc:  # pragma: no cover - library specific errors
        raise ValidationError("The PDF is corrupt or cannot be opened.") from exc


def validate_upload(
    filename: str,
    content: bytes,
    tool: str,
    max_bytes: int | None = None,
) -> tuple[str, str]:
    """Validate an upload against the tool rules. Returns (safe_filename, extension)."""
    rules = TOOL_RULES.get(tool)
    if rules is None:
        raise ValidationError("Unknown conversion tool.")

    safe_name = sanitize_filename(filename)
    ext = extension_of(safe_name)
    if ext not in rules.extensions:
        allowed = ", ".join(rules.extensions)
        raise ValidationError(f"Unsupported file type '{ext or 'unknown'}'. Allowed: {allowed}.")

    limit = max_bytes or settings.max_upload_bytes
    if len(content) == 0:
        raise ValidationError("The uploaded file is empty.")
    if len(content) > limit:
        raise ValidationError(f"File exceeds the maximum upload size of {limit // (1024 * 1024)} MB.")

    _check_signature(content, ext, rules.kind)

    if rules.kind == "docx" or rules.kind == "pptx":
        _check_ooxml(content, ext)

    if rules.kind == "pdf":
        inspect_pdf(content)

    return safe_name, ext
