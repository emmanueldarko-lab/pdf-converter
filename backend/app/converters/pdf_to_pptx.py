"""PDF -> PPTX conversion: image-per-slide and editable reconstruction modes."""
from pathlib import Path

from app.converters.common import (
    ConversionError,
    ConversionResult,
    OutputFile,
    ProgressCallback,
    noop_progress,
    open_pdf,
    parse_page_ranges,
)
from app.utils.files import output_name

SLIDE_SIZES = {
    "16:9": (13.333, 7.5),
    "4:3": (10.0, 7.5),
    "a4": (11.693, 8.268),
}


def _render_page(page, dpi: int, destination: Path) -> None:
    pixmap = page.get_pixmap(dpi=dpi, alpha=False)
    pixmap.save(str(destination))


def _apply_slide_size(prs, size: str, page_width_pt: float, page_height_pt: float) -> None:
    from pptx.util import Emu

    if size in SLIDE_SIZES:
        width_in, height_in = SLIDE_SIZES[size]
        prs.slide_width = Emu(int(width_in * 914400))
        prs.slide_height = Emu(int(height_in * 914400))
    else:  # auto - match the PDF page
        prs.slide_width = Emu(int(page_width_pt * 12700))
        prs.slide_height = Emu(int(page_height_pt * 12700))


def _fit_box(img_w: int, img_h: int, slide_w: int, slide_h: int) -> tuple[int, int, int, int]:
    scale = min(slide_w / img_w, slide_h / img_h)
    width = int(img_w * scale)
    height = int(img_h * scale)
    left = (slide_w - width) // 2
    top = (slide_h - height) // 2
    return left, top, width, height


def _image_mode(pdf_path: Path, destination: Path, pages: list[int], size: str, dpi: int, progress: ProgressCallback) -> None:
    from pptx import Presentation
    from pptx.util import Emu

    source = open_pdf(pdf_path)
    prs = Presentation()
    first = source[pages[0]]
    _apply_slide_size(prs, size, first.rect.width, first.rect.height)
    slide_w, slide_h = int(prs.slide_width), int(prs.slide_height)
    blank = prs.slide_layouts[6]

    total = max(len(pages), 1)
    for position, index in enumerate(pages):
        page = source[index]
        image_path = destination.parent / f"_page_{index + 1}.png"
        _render_page(page, dpi, image_path)

        slide = prs.slides.add_slide(blank)
        from PIL import Image

        with Image.open(image_path) as img:
            img_w, img_h = img.size
        left, top, width, height = _fit_box(img_w, img_h, slide_w, slide_h)
        slide.shapes.add_picture(str(image_path), Emu(left), Emu(top), Emu(width), Emu(height))
        image_path.unlink(missing_ok=True)
        progress(10 + int(80 * (position + 1) / total), f"Rendering page {index + 1} as a slide")

    source.close()
    prs.save(destination)


def _editable_mode(pdf_path: Path, destination: Path, pages: list[int], size: str, progress: ProgressCallback) -> None:
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
    from pptx.util import Emu, Pt

    source = open_pdf(pdf_path)
    prs = Presentation()
    first = source[pages[0]]
    page_w, page_h = first.rect.width, first.rect.height
    _apply_slide_size(prs, size, page_w, page_h)
    slide_w, slide_h = int(prs.slide_width), int(prs.slide_height)
    blank = prs.slide_layouts[6]

    if size in SLIDE_SIZES:
        scale = min(slide_w / (page_w * 12700), slide_h / (page_h * 12700))
    else:
        scale = 1.0
    offset_x = (slide_w - page_w * 12700 * scale) / 2
    offset_y = (slide_h - page_h * 12700 * scale) / 2

    def to_emu_x(value_pt: float) -> int:
        return int(offset_x + value_pt * 12700 * scale)

    def to_emu_y(value_pt: float) -> int:
        return int(offset_y + value_pt * 12700 * scale)

    total = max(len(pages), 1)
    for position, index in enumerate(pages):
        page = source[index]
        slide = prs.slides.add_slide(blank)

        # Place raster images first so text stays readable above them.
        try:
            for image_info in page.get_images(full=True):
                xref = image_info[0]
                rects = page.get_image_rects(xref)
                if not rects:
                    continue
                try:
                    extracted = source.extract_image(xref)
                    image_path = destination.parent / f"_img_{xref}.{extracted['ext']}"
                    image_path.write_bytes(extracted["image"])
                except Exception:
                    continue
                rect = rects[0]
                left, top = to_emu_x(rect.x0), to_emu_y(rect.y0)
                width = max(int(rect.width * 12700 * scale), 10000)
                height = max(int(rect.height * 12700 * scale), 10000)
                try:
                    slide.shapes.add_picture(str(image_path), Emu(left), Emu(top), Emu(width), Emu(height))
                except Exception:
                    pass
                finally:
                    image_path.unlink(missing_ok=True)
        except Exception:
            pass

        data = page.get_text("dict")
        for block in data.get("blocks", []):
            if block.get("type") != 0:
                continue
            x0, y0, x1, y1 = block["bbox"]
            width = max(x1 - x0, 12)
            height = max(y1 - y0, 12)
            textbox = slide.shapes.add_textbox(
                Emu(to_emu_x(x0)),
                Emu(to_emu_y(y0)),
                Emu(int(width * 12700 * scale)),
                Emu(int(height * 12700 * scale)),
            )
            frame = textbox.text_frame
            frame.word_wrap = True
            frame.margin_left = 0
            frame.margin_right = 0
            frame.margin_top = 0
            frame.margin_bottom = 0
            frame.vertical_anchor = MSO_ANCHOR.TOP

            lines = block.get("lines", [])
            first_line = True
            for line in lines:
                spans = [span for span in line.get("spans", []) if span.get("text", "").strip()]
                if not spans:
                    continue
                paragraph = frame.paragraphs[0] if first_line else frame.add_paragraph()
                first_line = False
                paragraph.alignment = PP_ALIGN.LEFT
                for span in spans:
                    run = paragraph.add_run()
                    run.text = span["text"]
                    font = run.font
                    font.size = Pt(max(min(span.get("size", 12) * scale, 96), 6))
                    font.name = span.get("font", "Arial")
                    font.bold = bool(span.get("flags", 0) & 16)
                    font.italic = bool(span.get("flags", 0) & 2)
                    color = span.get("color", 0)
                    font.color.rgb = RGBColor((color >> 16) & 0xFF, (color >> 8) & 0xFF, color & 0xFF)

        progress(10 + int(80 * (position + 1) / total), f"Reconstructing page {index + 1}")

    source.close()
    prs.save(destination)


def convert_pdf_to_pptx(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source_path = files[0]
    mode = str(options.get("mode", "image")).lower()
    size = str(options.get("slide_size", "auto")).lower()
    if size not in {"auto", *SLIDE_SIZES.keys()}:
        size = "auto"
    dpi = int(options.get("dpi", 150) or 150)
    dpi = max(96, min(dpi, 300))

    pdf = open_pdf(source_path)
    page_count = pdf.page_count
    pages = parse_page_ranges(options.get("pages"), page_count)
    pdf.close()

    destination = workdir / output_name(source_path.name, "", "pptx")
    progress(5, "Preparing presentation")

    if mode == "editable":
        _editable_mode(source_path, destination, pages, size, progress)
        engine = "editable-reconstruction"
        note = (
            "Text and images were extracted into editable slide elements. Complex layouts, "
            "charts and vector graphics are approximated; image mode preserves the exact look."
        )
    else:
        _image_mode(source_path, destination, pages, size, dpi, progress)
        engine = "image-per-slide"
        note = "Each PDF page was placed on its own slide as a high-resolution image. The slides are not editable."

    progress(92, "Saving presentation")
    if not destination.exists() or destination.stat().st_size == 0:
        raise ConversionError("The presentation could not be generated.")

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                label="PowerPoint presentation",
            )
        ],
        engine=engine,
        note=note,
    )
