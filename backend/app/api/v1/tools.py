"""PDF utility endpoints: merge, split, compress, rotate, protect, extract."""
from fastapi import APIRouter, Depends, File, Form, Request, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_optional_user, rate_limit
from app.api.v1._conversion import handle_conversion
from app.models import User
from app.schemas.jobs import JobOut

router = APIRouter(prefix="/tools", tags=["PDF Tools"])


@router.post("/merge-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def merge_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("merge-pdf", files, options, request, db, user)


@router.post("/split-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def split_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("split-pdf", files, options, request, db, user)


@router.post("/compress-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def compress_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("compress-pdf", files, options, request, db, user)


@router.post("/rotate-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def rotate_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("rotate-pdf", files, options, request, db, user)


@router.post("/protect-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def protect_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("protect-pdf", files, options, request, db, user)


@router.post("/extract-pages", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def extract_pages(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("extract-pdf-pages", files, options, request, db, user)
