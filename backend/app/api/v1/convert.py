"""Document conversion endpoints."""
from fastapi import APIRouter, Depends, File, Form, Request, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_optional_user, rate_limit
from app.api.v1._conversion import handle_conversion
from app.models import User
from app.schemas.jobs import JobOut

router = APIRouter(prefix="/convert", tags=["Conversion"])


@router.post("/pdf-to-word", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def pdf_to_word(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("pdf-to-word", files, options, request, db, user)


@router.post("/pdf-to-powerpoint", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def pdf_to_powerpoint(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("pdf-to-powerpoint", files, options, request, db, user)


@router.post("/word-to-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def word_to_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("word-to-pdf", files, options, request, db, user)


@router.post("/powerpoint-to-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def powerpoint_to_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("powerpoint-to-pdf", files, options, request, db, user)


@router.post("/pdf-to-jpg", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def pdf_to_jpg(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("pdf-to-jpg", files, options, request, db, user)


@router.post("/jpg-to-pdf", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
async def jpg_to_pdf(
    request: Request,
    files: list[UploadFile] = File(...),
    options: str = Form("{}"),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
    _: None = Depends(rate_limit),
):
    return await handle_conversion("jpg-to-pdf", files, options, request, db, user)
