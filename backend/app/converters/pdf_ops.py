"""PDF utilities: merge, split, compress, rotate, protect and page extraction."""
import io
import secrets
from pathlib import Path

import fitz
from pypdf import PdfReader, PdfWriter

from app.converters.common import (
    ConversionError,
    ConversionResult,
    OutputFile,
    ProgressCallback,
    noop_progress,
    open_pdf,
    parse_page_ranges,
    zip_files,
)
from app.utils.files import output_name


def _reader(path: Path) -> PdfReader:
    try:
        reader = PdfReader(str(path))
    except Exception as exc:
        raise ConversionError(f"'{path.name}' is not a valid PDF.") from exc
    if reader.is_encrypted:
        try:
            if reader.decrypt("") == 0:
                raise ConversionError(f"'{path.name}' is password protected.")
        except ConversionError:
            raise
        except Exception as exc:
            raise ConversionError(f"'{path.name}' is password protected.") from exc
    if len(reader.pages) == 0:
        raise ConversionError(f"'{path.name}' has no pages.")
    return reader


def _parse_range_groups(spec: str | None, page_count: int) -> list[list[int]]:
    if not spec or not spec.strip():
        return [[page] for page in range(page_count)]
    groups: list[list[int]] = []
    for chunk in spec.split(","):
        part = chunk.strip()
        if not part:
            continue
        groups.append(parse_page_ranges(part, page_count))
    if not groups:
        raise ConversionError("No pages were selected for splitting.")
    return groups


def merge_pdfs(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    if len(files) < 2:
        raise ConversionError("Please upload at least two PDF files to merge.")

    writer = PdfWriter()
    total = len(files)
    for position, path in enumerate(files):
        reader = _reader(path)
        for page in reader.pages:
            writer.add_page(page)
        progress(10 + int(75 * (position + 1) / total), f"Adding {path.name}")

    destination = workdir / output_name(files[0].name, "_merged", "pdf")
    with open(destination, "wb") as handle:
        writer.write(handle)

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="Merged PDF",
            )
        ],
        engine="pypdf",
        note=f"{total} documents merged into one PDF.",
    )


def split_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source = files[0]
    reader = _reader(source)
    page_count = len(reader.pages)
    mode = str(options.get("mode", "ranges")).lower()

    if mode == "all":
        groups = [[page] for page in range(page_count)]
    else:
        groups = _parse_range_groups(options.get("ranges"), page_count)

    outputs: list[OutputFile] = []
    generated: list[Path] = []
    total = max(len(groups), 1)

    for position, group in enumerate(groups):
        writer = PdfWriter()
        for index in group:
            writer.add_page(reader.pages[index])
        if len(group) == 1:
            label = f"Page {group[0] + 1}"
            filename = f"{source.stem}_page_{group[0] + 1}.pdf"
        else:
            label = f"Pages {group[0] + 1}-{group[-1] + 1}"
            filename = f"{source.stem}_pages_{group[0] + 1}-{group[-1] + 1}.pdf"
        destination = workdir / filename
        with open(destination, "wb") as handle:
            writer.write(handle)
        generated.append(destination)
        outputs.append(
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label=label,
            )
        )
        progress(10 + int(75 * (position + 1) / total), f"Writing {label.lower()}")

    if len(generated) > 1:
        archive = workdir / output_name(source.name, "_split", "zip")
        zip_files(generated, archive)
        outputs.insert(
            0,
            OutputFile(
                path=archive,
                filename=archive.name,
                content_type="application/zip",
                label=f"All {len(generated)} PDFs (ZIP)",
            ),
        )

    return ConversionResult(
        outputs=outputs,
        engine="pypdf",
        note=f"Split into {len(generated)} PDF document(s).",
    )


def extract_pages(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source = files[0]
    reader = _reader(source)
    pages = parse_page_ranges(options.get("pages"), len(reader.pages))

    writer = PdfWriter()
    total = max(len(pages), 1)
    for position, index in enumerate(pages):
        writer.add_page(reader.pages[index])
        progress(10 + int(70 * (position + 1) / total), f"Extracting page {index + 1}")

    destination = workdir / output_name(source.name, "_extracted", "pdf")
    with open(destination, "wb") as handle:
        writer.write(handle)

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="Extracted pages",
            )
        ],
        engine="pypdf",
        note=f"{len(pages)} page(s) extracted.",
    )


def rotate_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source = files[0]
    try:
        angle = int(options.get("angle", 90))
    except (TypeError, ValueError) as exc:
        raise ConversionError("Rotation angle must be 90, 180 or 270 degrees.") from exc
    if angle not in {90, 180, 270}:
        raise ConversionError("Rotation angle must be 90, 180 or 270 degrees.")

    reader = _reader(source)
    page_count = len(reader.pages)
    pages = parse_page_ranges(options.get("pages"), page_count)
    writer = PdfWriter()

    for index in range(page_count):
        page = reader.pages[index]
        if index in pages:
            page.rotate(angle)
        writer.add_page(page)
        progress(10 + int(75 * (index + 1) / max(page_count, 1)), f"Rotating page {index + 1}")

    destination = workdir / output_name(source.name, "_rotated", "pdf")
    with open(destination, "wb") as handle:
        writer.write(handle)

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="Rotated PDF",
            )
        ],
        engine="pypdf",
        note=f"Rotated {len(pages)} of {page_count} page(s) by {angle} degrees.",
    )


def protect_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source = files[0]
    password = str(options.get("password") or "")
    if len(password) < 6:
        raise ConversionError("Please choose a password with at least 6 characters.")
    if len(password) > 128:
        raise ConversionError("The password is too long (maximum 128 characters).")

    reader = _reader(source)
    writer = PdfWriter()
    progress(25, "Copying pages")
    for page in reader.pages:
        writer.add_page(page)

    owner_password = secrets.token_urlsafe(24)
    algorithm = "AES-256"
    note = "The PDF is encrypted with AES-256. Keep the password safe - it cannot be recovered."
    try:
        writer.encrypt(user_password=password, owner_password=owner_password, algorithm=algorithm)
    except Exception:
        algorithm = "RC4-128"
        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
        writer.encrypt(user_password=password, owner_password=owner_password, algorithm=algorithm)
        note = (
            "The PDF is encrypted with RC4-128 because AES support is unavailable on this server. "
            "Keep the password safe - it cannot be recovered."
        )

    progress(75, "Encrypting document")
    destination = workdir / output_name(source.name, "_protected", "pdf")
    with open(destination, "wb") as handle:
        writer.write(handle)

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="Protected PDF",
            )
        ],
        engine=f"pypdf-{algorithm.lower()}",
        note=note,
    )


COMPRESSION_LEVELS = {
    "low": (2200, 85),
    "medium": (1600, 75),
    "high": (1100, 60),
}


def compress_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source = files[0]
    level = str(options.get("level", "medium")).lower()
    if level not in COMPRESSION_LEVELS:
        level = "medium"
    max_dim, quality = COMPRESSION_LEVELS[level]
    original_size = source.stat().st_size

    document = open_pdf(source)
    page_count = document.page_count
    replaced = 0

    try:
        from PIL import Image

        for position, page in enumerate(document):
            try:
                images = page.get_images(full=True)
            except Exception:
                images = []
            for image_info in images:
                xref = image_info[0]
                try:
                    pixmap = fitz.Pixmap(document, xref)
                    if pixmap.width <= max_dim and pixmap.height <= max_dim and pixmap.n <= 3:
                        continue
                    if pixmap.n - pixmap.alpha >= 4:
                        pixmap = fitz.Pixmap(fitz.csRGB, pixmap)
                    png_bytes = pixmap.tobytes("png")
                    with Image.open(io.BytesIO(png_bytes)) as image:
                        image = image.convert("RGB")
                        if max(image.size) > max_dim:
                            ratio = max_dim / max(image.size)
                            new_size = (max(int(image.width * ratio), 1), max(int(image.height * ratio), 1))
                            image = image.resize(new_size, Image.LANCZOS)
                        buffer = io.BytesIO()
                        image.save(buffer, format="JPEG", quality=quality, optimize=True)
                    page.replace_image(xref, stream=buffer.getvalue())
                    replaced += 1
                except Exception:
                    continue
            progress(5 + int(70 * (position + 1) / max(page_count, 1)), f"Optimising page {position + 1}")

        destination = workdir / output_name(source.name, "_compressed", "pdf")
        document.save(
            destination,
            garbage=4,
            deflate=True,
            deflate_images=True,
            deflate_fonts=True,
            clean=True,
        )
    finally:
        document.close()

    compressed_size = destination.stat().st_size if destination.exists() else 0
    if compressed_size == 0 or compressed_size >= original_size:
        # Never pretend that compression worked when it did not.
        fallback = workdir / output_name(source.name, "_compressed", "pdf")
        fallback.write_bytes(source.read_bytes())
        percent = 0.0
        note = (
            "This PDF is already well optimised, so it could not be made smaller. "
            "The original file has been returned unchanged."
        )
        compressed_size = original_size
    else:
        percent = round((1 - compressed_size / original_size) * 100, 1)
        note = f"File size reduced by {percent}% ({original_size} bytes -> {compressed_size} bytes)."

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="Compressed PDF",
            )
        ],
        engine="pymupdf-optimiser",
        note=note,
        metadata={
            "original_size": original_size,
            "compressed_size": compressed_size,
            "compression_percent": percent,
            "images_optimised": replaced,
        },
    )
