"""
app/core/config.py
Central configuration — values come from environment or .env file.
"""
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ── Project ───────────────────────────────────────────────────
    PROJECT_NAME: str = "SoundGuard API"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api/v1"

    # ── CORS ──────────────────────────────────────────────────────
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
    ]

    # ── Database ──────────────────────────────────────────────────
    DATABASE_URL: str = "sqlite+aiosqlite:///./soundguard.db"

    # ── Storage ───────────────────────────────────────────────────
    UPLOAD_DIR: Path = Path("uploads")
    EXPORT_DIR: Path = Path("exports")

    # ── Upload limits ─────────────────────────────────────────────
    MAX_UPLOAD_SIZE_BYTES: int = 100 * 1024 * 1024   # 100 MB

    ALLOWED_CONTENT_TYPES: list[str] = [
        "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav",
        "audio/aac", "audio/ogg", "audio/flac", "audio/x-flac",
        "audio/m4a", "audio/x-m4a", "audio/mp4",
    ]
    ALLOWED_EXTENSIONS: list[str] = [
        ".mp3", ".wav", ".aac", ".ogg", ".flac", ".m4a",
    ]

    # ── Edit operations (mirrors frontend EditOperation.type) ─────
    VALID_OP_TYPES: list[str] = [
        "cut", "silence", "trim", "split", "copy", "paste", "delete",
    ]

    class Config:
        env_file = ".env"


settings = Settings()

# Ensure dirs exist on import
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.EXPORT_DIR.mkdir(parents=True, exist_ok=True)
