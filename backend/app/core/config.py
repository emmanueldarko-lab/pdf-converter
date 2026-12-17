"""Application configuration loaded from environment variables."""
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "PDF Master"
    app_version: str = "1.0.0"
    environment: str = "development"
    debug: bool = True
    secret_key: str = "dev-only-secret-change-me-in-production"
    frontend_url: str = "http://localhost:5173"
    api_prefix: str = "/api/v1"

    # Database
    database_url: str = f"sqlite:///{(BASE_DIR / 'pdfmaster.db').as_posix()}"
    auto_create_tables: bool = True

    # Auth
    access_token_expire_minutes: int = 60 * 24 * 7
    download_token_expire_minutes: int = 120

    # Storage
    storage_backend: str = "local"  # local | s3
    storage_dir: str = str(BASE_DIR / "storage")
    s3_bucket: str | None = None
    s3_region: str = "us-east-1"
    s3_endpoint_url: str | None = None
    s3_access_key_id: str | None = None
    s3_secret_access_key: str | None = None

    # Limits
    max_upload_size_mb: int = 25
    premium_max_upload_size_mb: int = 100
    max_files_per_request: int = 20
    max_pdf_pages: int = 500
    file_ttl_minutes: int = 60
    history_retention_days: int = 30
    conversion_timeout_seconds: int = 300
    rate_limit_per_minute: int = 30
    auth_rate_limit_per_minute: int = 15
    daily_free_conversions: int = 20
    daily_premium_conversions: int = 500

    # Workers
    worker_mode: str = "thread"  # thread | celery
    worker_concurrency: int = 2
    redis_url: str | None = None
    celery_broker_url: str | None = None
    celery_result_backend: str | None = None

    # External tools
    libreoffice_path: str | None = None
    tesseract_path: str | None = None

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Email (optional)
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_from: str = "no-reply@pdfmaster.app"
    smtp_use_tls: bool = True

    # Payments (optional)
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    stripe_price_pro_monthly: str | None = None

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @field_validator("database_url")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        """Accept the URLs managed platforms hand out (postgres://...) and use psycopg 3."""
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value[len(prefix):]
        return value

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def premium_max_upload_bytes(self) -> int:
        return self.premium_max_upload_size_mb * 1024 * 1024

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    @property
    def storage_path(self) -> Path:
        path = Path(self.storage_dir)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def libreoffice_binary(self) -> str | None:
        import shutil

        if self.libreoffice_path:
            return self.libreoffice_path
        for name in ("soffice", "soffice.exe", "libreoffice"):
            found = shutil.which(name)
            if found:
                return found
        common = [
            r"C:\Program Files\LibreOffice\program\soffice.exe",
            r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
            "/usr/bin/soffice",
            "/usr/bin/libreoffice",
            "/Applications/LibreOffice.app/Contents/MacOS/soffice",
        ]
        for candidate in common:
            if Path(candidate).exists():
                return candidate
        return None

    @property
    def tesseract_binary(self) -> str | None:
        import shutil

        if self.tesseract_path:
            return self.tesseract_path
        found = shutil.which("tesseract")
        if found:
            return found
        common = [
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            "/usr/bin/tesseract",
            "/usr/local/bin/tesseract",
        ]
        for candidate in common:
            if Path(candidate).exists():
                return candidate
        return None


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
