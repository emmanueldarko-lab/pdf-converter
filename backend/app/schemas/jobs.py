from datetime import datetime

from pydantic import BaseModel


class OutputFileOut(BaseModel):
    id: str
    filename: str
    size: int
    content_type: str
    label: str | None
    download_url: str
    expires_at: datetime


class JobOut(BaseModel):
    id: str
    tool: str
    status: str
    progress: int
    message: str | None
    error: str | None
    input_filename: str
    input_size: int
    input_count: int
    output_size: int | None
    engine: str | None
    note: str | None
    created_at: datetime
    completed_at: datetime | None
    expires_at: datetime
    outputs: list[OutputFileOut]
    download_url: str | None


class JobListOut(BaseModel):
    items: list[JobOut]
    total: int
    page: int
    page_size: int


class StatsOut(BaseModel):
    total_conversions: int
    conversions_this_month: int
    successful: int
    failed: int
    by_tool: dict[str, int]
    storage_bytes: int
    recent: list[JobOut]
