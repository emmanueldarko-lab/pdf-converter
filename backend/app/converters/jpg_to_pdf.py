"""JPG/PNG/WebP -> PDF conversion."""
from pathlib import Path

from PIL import Image, ImageOps

from app.converters.common import ConversionError, ConversionResult, OutputFile, ProgressCallback, noop_progress
from app.utils.files import output_name

PAGE_SIZES = {
    "a4": (595.28, 841.89),
    "letter": (612.0, 792.0),
}


def _load_image(path: Path) -> Image.Image:
    try:
        image = Image.open(path)
        image = ImageOps.exif_transpose(image)
        image.load()
    except Exception as exc:
        raise ConversionError(f"'{path.name}' is not a readable image.") from exc

    if image.mode in {"RGBA", "LA", "P"}:
        background = Image.new("RGB", image.size, (255, 255, 255))
        rgba = image.convert("RGBA")
        background.paste(rgba, mask=rgba.split()[-1])
        return background
    return image.convert("RGB")


def _compose_page(image: Image.Image, page_size: str, orientation: str, margin_mm: int) -> Image.Image:
    if page_size == "fit":
        return image

    width, height = PAGE_SIZES.get(page_size, PAGE_SIZES["a4"])
    if orientation == "landscape":
        width, height = height, width
    elif orientation == "auto" and image.width > image.height:
        width, height = height, width

    margin = int(margin_mm * 72 / 25.4)
    usable_w = max(width - 2 * margin, 1)
    usable_h = max(height - 2 * margin, 1)
    scale = min(usable_w / image.width, usable_h / image.height)
    new_w = max(int(image.width * scale), 1)
    new_h = max(int(image.height * scale), 1)
    resized = image.resize((new_w, new_h), Image.LANCZOS)

    page = Image.new("RGB", (int(width), int(height)), (255, 255, 255))
    page.paste(resized, ((int(width) - new_w) // 2, (int(height) - new_h) // 2))
    return page


def convert_jpg_to_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    if not files:
        raise ConversionError("Please upload at least one image.")

    page_size = str(options.get("page_size", "a4")).lower()
    orientation = str(options.get("orientation", "auto")).lower()
    margin_mm = int(options.get("margin", 10) or 0)
    margin_mm = max(0, min(margin_mm, 50))

    pages: list[Image.Image] = []
    total = len(files)
    for position, path in enumerate(files):
        image = _load_image(path)
        pages.append(_compose_page(image, page_size, orientation, margin_mm))
        progress(10 + int(75 * (position + 1) / total), f"Adding image {position + 1} of {total}")

    destination = workdir / output_name(files[0].name, "_images", "pdf")
    try:
        first, *rest = pages
        first.save(
            destination,
            "PDF",
            resolution=72.0,
            save_all=True,
            append_images=rest,
            quality=90,
        )
    except Exception as exc:
        raise ConversionError(f"Could not build the PDF: {exc}") from exc

    progress(92, "Finalising PDF")
    if not destination.exists() or destination.stat().st_size == 0:
        raise ConversionError("The PDF could not be generated.")

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="PDF document",
            )
        ],
        engine="pillow",
        note=f"{total} image(s) combined into one PDF ({page_size.upper()} pages).",
    )
