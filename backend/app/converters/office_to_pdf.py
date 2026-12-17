"""Word/PowerPoint -> PDF. Uses LibreOffice when available, with a ReportLab fallback."""
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape

from app.converters.common import (
    ConversionError,
    ConversionResult,
    OutputFile,
    ProgressCallback,
    noop_progress,
)
from app.core.config import settings
from app.utils.files import output_name


def _libreoffice_convert(source: Path, outdir: Path) -> Path | None:
    binary = settings.libreoffice_binary
    if not binary:
        return None

    profile_dir = outdir / "_lo_profile"
    profile_dir.mkdir(parents=True, exist_ok=True)
    command = [
        binary,
        "--headless",
        "--norestore",
        "--nolockcheck",
        "--nodefault",
        f"-env:UserInstallation={profile_dir.as_uri()}",
        "--convert-to",
        "pdf",
        "--outdir",
        str(outdir),
        str(source),
    ]
    try:
        subprocess.run(
            command,
            capture_output=True,
            timeout=settings.conversion_timeout_seconds,
            check=False,
        )
    except (subprocess.TimeoutExpired, OSError):
        return None

    expected = outdir / f"{source.stem}.pdf"
    if expected.exists() and expected.stat().st_size > 0:
        return expected
    return None


def _docx_to_pdf_basic(source: Path, destination: Path) -> None:
    """Basic DOCX rendering with ReportLab: paragraphs, headings, tables and images."""
    from docx import Document
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import cm
    from reportlab.platypus import Image as RLImage
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    document = Document(str(source))
    styles = getSampleStyleSheet()
    heading_styles = {
        1: ParagraphStyle("H1x", parent=styles["Heading1"], fontSize=20, spaceAfter=10),
        2: ParagraphStyle("H2x", parent=styles["Heading2"], fontSize=16, spaceAfter=8),
        3: ParagraphStyle("H3x", parent=styles["Heading3"], fontSize=13, spaceAfter=6),
    }
    body = ParagraphStyle("Bodyx", parent=styles["BodyText"], fontSize=10.5, leading=15, spaceAfter=6)

    story = []
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if not text:
            story.append(Spacer(1, 4))
            continue
        style_name = (paragraph.style.name or "").lower()
        if style_name.startswith("heading"):
            try:
                level = int(style_name.replace("heading", "").strip() or 1)
            except ValueError:
                level = 1
            style = heading_styles.get(min(level, 3), heading_styles[1])
        elif "title" in style_name:
            style = heading_styles[1]
        else:
            style = body
        story.append(Paragraph(escape(text).replace("\n", "<br/>"), style))

    for table in document.tables:
        rows = []
        for row in table.rows:
            rows.append([cell.text.strip() for cell in row.cells])
        if not rows:
            continue
        report_table = Table(rows, repeatRows=1)
        report_table.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eff6ff")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.append(report_table)
        story.append(Spacer(1, 8))

    for shape in document.inline_shapes:
        try:
            embed = shape._inline.graphic.graphicData.pic.blipFill.blip.embed
            part = document.part.related_parts[embed]
            import io

            image = RLImage(io.BytesIO(part.blob))
            max_width = A4[0] - 4 * cm
            if image.imageWidth > max_width:
                ratio = max_width / image.imageWidth
                image.drawWidth = max_width
                image.drawHeight = image.imageHeight * ratio
            story.append(image)
            story.append(Spacer(1, 8))
        except Exception:
            continue

    if not story:
        story.append(Paragraph("The document did not contain any readable content.", body))

    doc = SimpleDocTemplate(
        str(destination),
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        title=source.stem,
    )
    doc.build(story)


def _pptx_to_pdf_basic(source: Path, destination: Path) -> None:
    """Basic PPTX rendering with ReportLab: slide text and pictures."""
    import io

    from PIL import Image as PILImage
    from pptx import Presentation
    from reportlab.lib.utils import ImageReader, simpleSplit
    from reportlab.pdfgen import canvas as pdf_canvas

    presentation = Presentation(str(source))
    width_pt = max(presentation.slide_width / 12700, 100)
    height_pt = max(presentation.slide_height / 12700, 100)

    pdf = pdf_canvas.Canvas(str(destination), pagesize=(width_pt, height_pt))

    for slide in presentation.slides:
        pdf.setFillColorRGB(1, 1, 1)
        pdf.rect(0, 0, width_pt, height_pt, fill=1, stroke=0)

        shapes = sorted(slide.shapes, key=lambda shape: (shape.top or 0, shape.left or 0))
        for shape in shapes:
            left = (shape.left or 0) / 12700
            top = (shape.top or 0) / 12700
            width = (shape.width or 0) / 12700
            height = (shape.height or 0) / 12700

            if getattr(shape, "shape_type", None) == 13 or hasattr(shape, "image"):
                try:
                    image = ImageReader(io.BytesIO(shape.image.blob))
                    pdf.drawImage(
                        image,
                        left,
                        height_pt - top - height,
                        width=width,
                        height=height,
                        preserveAspectRatio=True,
                        anchor="c",
                        mask="auto",
                    )
                    continue
                except Exception:
                    pass

            if not getattr(shape, "has_text_frame", False) or not shape.has_text_frame:
                continue
            text = shape.text_frame.text.strip()
            if not text:
                continue

            font_size = 14
            bold = False
            for paragraph in shape.text_frame.paragraphs:
                for run in paragraph.runs:
                    if run.font.size:
                        font_size = max(run.font.size.pt, 6)
                    if run.font.bold:
                        bold = True
                if paragraph.runs:
                    break

            pdf.setFillColorRGB(0.12, 0.16, 0.22)
            pdf.setFont("Helvetica-Bold" if bold else "Helvetica", min(font_size, 40))
            line_height = min(font_size, 40) * 1.25
            lines = simpleSplit(text, "Helvetica-Bold" if bold else "Helvetica", min(font_size, 40), max(width, 20))
            y = height_pt - top - line_height
            for line in lines:
                if y < 0:
                    break
                pdf.drawString(left, y, line)
                y -= line_height

        pdf.showPage()

    pdf.save()


def convert_office_to_pdf(
    files: list[Path],
    options: dict,
    workdir: Path,
    progress: ProgressCallback = noop_progress,
) -> ConversionResult:
    source_path = files[0]
    extension = source_path.suffix.lower()
    destination = workdir / output_name(source_path.name, "", "pdf")

    progress(10, "Preparing document")
    engine = "libreoffice"
    note: str | None = None

    converted = None
    if settings.libreoffice_binary:
        progress(25, "Converting with LibreOffice")
        converted = _libreoffice_convert(source_path, workdir)
    if converted is None:
        progress(45, "Converting with built-in renderer")
        try:
            if extension == ".docx":
                _docx_to_pdf_basic(source_path, destination)
            elif extension == ".pptx":
                _pptx_to_pdf_basic(source_path, destination)
            else:
                raise ConversionError("Unsupported Office file type.")
        except ConversionError:
            raise
        except Exception as exc:
            raise ConversionError(f"Document to PDF conversion failed: {exc}") from exc
        engine = "basic-renderer"
        note = (
            "LibreOffice is not installed on this server, so a built-in renderer was used. "
            "Text and tables are preserved, but advanced layout, fonts and effects may differ. "
            "Install LibreOffice for high-fidelity conversion."
        )
    else:
        if converted != destination:
            converted.replace(destination)
        note = "Converted with LibreOffice for high-fidelity formatting."

    progress(90, "Finalising PDF")
    if not destination.exists() or destination.stat().st_size == 0:
        raise ConversionError("The PDF could not be generated from this document.")

    return ConversionResult(
        outputs=[
            OutputFile(
                path=destination,
                filename=destination.name,
                content_type="application/pdf",
                label="PDF document",
            )
        ],
        engine=engine,
        note=note,
    )
