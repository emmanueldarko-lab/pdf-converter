"""File naming helpers."""
import uuid
from pathlib import Path


def output_name(original: str, suffix: str, extension: str) -> str:
    """Build a friendly output name from the original upload name."""
    stem = Path(original).stem[:80] or "document"
    stem = stem.replace(" ", "_")
    return f"{stem}{suffix}.{extension.lstrip('.')}"


def random_key(prefix: str = "files", extension: str = "") -> str:
    token = uuid.uuid4().hex
    if extension:
        return f"{prefix}/{token}.{extension.lstrip('.')}"
    return f"{prefix}/{token}"


def human_size(size: int | None) -> str:
    if not size:
        return "0 B"
    value = float(size)
    for unit in ("B", "KB", "MB", "GB"):
        if value < 1024 or unit == "GB":
            return f"{value:.1f} {unit}" if unit != "B" else f"{int(value)} B"
        value /= 1024
    return f"{value:.1f} GB"
