from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        # .env còn chứa POSTGRES_USER/PASSWORD/DB, REDIS_PASSWORD (docker compose dùng,
        # app không cần) → bỏ qua biến lạ thay vì báo lỗi.
        extra="ignore",
        # Biến để trống (vd GEMINI_RPM=) coi như chưa đặt, dùng giá trị mặc định/None.
        env_ignore_empty=True,
        # Lỗi validate không in giá trị đầu vào → không lộ secret vào log.
        hide_input_in_errors=True,
    )

    # --- Chung ---
    app_env: Literal["dev", "test", "prod"] = "dev"
    app_version: str = "0.1.0"
    commit_sha: str = "unknown"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    # --- Kết nối dữ liệu ---
    database_url: SecretStr
    redis_url: SecretStr

    # --- JWT ---
    jwt_secret: SecretStr = Field(min_length=32)
    access_token_minutes: int = Field(default=15, gt=0)
    refresh_token_days: int = Field(default=7, gt=0)

    # --- Gemini (Phase 2) ---
    gemini_api_key: SecretStr | None = None
    gemini_model_quiz: str = "gemini-3.5-flash-lite"
    gemini_model_report: str = "gemini-3.5-flash-lite"
    gemini_fallback_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: float = Field(default=180.0, gt=0)
    gemini_rpm: int | None = Field(default=15, gt=0)
    gemini_rpd: int | None = Field(default=1500, gt=0)
    ai_generations_per_host_per_day: int = Field(default=5, gt=0)
    gemini_gateway_mode: Literal["fake", "real"] = "fake"

    # --- Uploads ---
    upload_dir: str = "uploads"

    # --- Google OAuth & Email OTP ---
    google_client_id: str | None = None
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: SecretStr | None = None
    smtp_from: str | None = None
    email_otp_enabled: bool = False
    email_otp_ttl_seconds: int = Field(default=300, gt=0)

    # --- Sentry / GlitchTip (Phase 7 - Error Tracking & Tracing) ---
    sentry_dsn: SecretStr | None = None
    sentry_traces_sample_rate: float = Field(default=0.1, ge=0.0, le=1.0)

    @model_validator(mode="after")
    def _no_placeholder_secrets_in_prod(self) -> "Settings":
        if self.app_env == "prod":
            for name in ("database_url", "redis_url", "jwt_secret"):
                if "change-me" in getattr(self, name).get_secret_value():
                    raise ValueError(f"{name.upper()} vẫn là giá trị mẫu 'change-me'")
        return self


@lru_cache
def get_settings() -> Settings:
    """Tạo Settings một lần rồi dùng lại (cache)."""
    return Settings()
