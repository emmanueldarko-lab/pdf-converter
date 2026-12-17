"""PDF Master API application entry point."""
import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.models import SubscriptionPlan
from app.services.cleanup import cleanup_loop
from app.utils.validation import ValidationError
from app.workers.runner import shutdown_executor

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("pdfmaster")

FREE_FEATURES = [
    "All core PDF tools",
    "Files up to 25 MB",
    "20 conversions per day",
    "No registration required",
    "Automatic file deletion",
]

PRO_FEATURES = [
    "Everything in Free",
    "Files up to 100 MB",
    "500 conversions per day",
    "Priority processing queue",
    "Batch conversion",
    "Advanced OCR options",
    "Conversion history",
]


def seed_plans() -> None:
    db = SessionLocal()
    try:
        free = db.query(SubscriptionPlan).filter(SubscriptionPlan.code == "free").one_or_none()
        if free is None:
            db.add(
                SubscriptionPlan(
                    code="free",
                    name="Free",
                    description="Everything you need for everyday documents.",
                    price_cents=0,
                    features_json=__import__("json").dumps(FREE_FEATURES),
                    max_upload_mb=settings.max_upload_size_mb,
                    daily_limit=settings.daily_free_conversions,
                    sort_order=1,
                )
            )
        pro = db.query(SubscriptionPlan).filter(SubscriptionPlan.code == "pro").one_or_none()
        if pro is None:
            db.add(
                SubscriptionPlan(
                    code="pro",
                    name="Pro",
                    description="For power users and teams with large documents.",
                    price_cents=900,
                    features_json=__import__("json").dumps(PRO_FEATURES),
                    max_upload_mb=settings.premium_max_upload_size_mb,
                    daily_limit=settings.daily_premium_conversions,
                    sort_order=2,
                )
            )
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.auto_create_tables:
        Base.metadata.create_all(bind=engine)
    seed_plans()
    cleanup_task = asyncio.create_task(cleanup_loop())
    logger.info("PDF Master API started in %s mode", settings.environment)
    try:
        yield
    finally:
        cleanup_task.cancel()
        shutdown_executor()
        logger.info("PDF Master API stopped")


app = FastAPI(
    title="PDF Master API",
    description=(
        "Document conversion and PDF management API. Convert PDF to Word, PowerPoint and images, "
        "merge, split, compress, rotate, protect and extract PDF pages."
    ),
    version=settings.app_version,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Content-Disposition"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)

app.include_router(api_router, prefix=settings.api_prefix)


@app.exception_handler(ValidationError)
async def validation_error_handler(_request: Request, exc: ValidationError):
    return JSONResponse(status_code=400, content={"detail": exc.message})


@app.exception_handler(RequestValidationError)
async def request_validation_handler(_request: Request, exc: RequestValidationError):
    errors = exc.errors()
    message = "The request is invalid."
    if errors:
        first = errors[0]
        location = ".".join(str(part) for part in first.get("loc", []) if part != "body")
        message = f"{location}: {first.get('msg', 'invalid value')}" if location else first.get("msg", message)
    return JSONResponse(status_code=422, content={"detail": message})


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )


FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@app.get("/", include_in_schema=False)
def root():
    index = FRONTEND_DIST / "index.html"
    if index.is_file():
        return FileResponse(index)
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "ok",
        "docs": "/api/docs",
        "api": settings.api_prefix,
    }


if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    if full_path.startswith(("api/", "api", "docs", "redoc", "openapi")):
        raise HTTPException(status_code=404, detail="Not found")
    if not FRONTEND_DIST.exists():
        raise HTTPException(status_code=404, detail="Not found")

    candidate = (FRONTEND_DIST / full_path).resolve()
    try:
        candidate.relative_to(FRONTEND_DIST.resolve())
    except ValueError:
        raise HTTPException(status_code=404, detail="Not found") from None

    if full_path and candidate.is_file():
        return FileResponse(candidate)
    if full_path:
        # Prerendered pages are flat files (dist/pdf-to-word.html) for Vercel's cleanUrls.
        clean_file = FRONTEND_DIST / f"{full_path}.html"
        if clean_file.is_file():
            return FileResponse(clean_file)
        nested_index = candidate / "index.html"
        if nested_index.is_file():
            return FileResponse(nested_index)
    index = FRONTEND_DIST / "index.html"
    if index.is_file():
        return FileResponse(index)
    raise HTTPException(status_code=404, detail="Not found")
