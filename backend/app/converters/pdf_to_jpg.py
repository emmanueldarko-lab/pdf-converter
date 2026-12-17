"""PDF -> JPG conversion (individual images plus a ZIP archive)."""
from pathlib import Path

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


def convert_pdf_to_jpg(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source_path = files[0]
    dpi = int(options.get("dpi", 150) or 150)
    dpi = max(72, min(dpi, 300))
    quality = int(options.get("quality", 85) or 85)
    quality = max(40, min(quality, 100))

    pdf = open_pdf(source_path)
    page_count = pdf.page_count
    pages = parse_page_ranges(options.get("pages"), page_count)
    pdf.close()

    outputs: list[OutputFile] = []
    image_paths: list[Path] = []
    total = max(len(pages), 1)

    document = open_pdf(source_path)
    try:
        for position, index in enumerate(pages):
            page = document[index]
            pixmap = page.get_pixmap(dpi=dpi, alpha=False)
            image_path = workdir / f"{source_path.stem}_page_{index + 1}.jpg"
            pixmap.save(str(image_path), jpg_quality=quality)
            image_paths.append(image_path)
            outputs.append(
                OutputFile(
                    path=image_path,
                    filename=image_path.name,
                    content_type="image/jpeg",
                    label=f"Page {index + 1}",
                )
            )
            progress(10 + int(75 * (position + 1) / total), f"Rendering page {index + 1}")
    finally:
        document.close()

    if len(image_paths) > 1:
        archive_path = workdir / output_name(source_path.name, "_jpg", "zip")
        zip_files(image_paths, archive_path)
        outputs.insert(
            0,
            OutputFile(
                path=archive_path,
                filename=archive_path.name,
                content_type="application/zip",
                label=f"All {len(image_paths)} images (ZIP)",
            ),
        )

    if not outputs:
        raise ConversionError("No images were generated from this PDF.")

    return ConversionResult(
        outputs=outputs,
        engine="pymupdf-render",
        note=f"{len(image_paths)} page(s) rendered at {dpi} DPI with JPEG quality {quality}.",
    )
