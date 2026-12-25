"""Configuration and environment validation for BookRx."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from repo root (parent of backend/) or backend/
_REPO_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(_REPO_ROOT / ".env")
load_dotenv(Path(__file__).resolve().parent / ".env")


class Settings:
    sarvam_api_key: str = os.getenv("SARVAM_API_KEY", "").strip()
    sarvam_base_url: str = os.getenv("SARVAM_BASE_URL", "https://api.sarvam.ai").rstrip("/")
    sarvam_chat_model: str = os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b")
    sarvam_tts_model: str = os.getenv("SARVAM_TTS_MODEL", "bulbul:v4-flash")
    sarvam_tts_speaker: str = os.getenv("SARVAM_TTS_SPEAKER", "ishita_enhi_companion")
    sarvam_translate_model: str = os.getenv("SARVAM_TRANSLATE_MODEL", "mayura:v1")

    max_upload_bytes: int = 10 * 1024 * 1024  # 10 MB
    allowed_upload_types: frozenset[str] = frozenset(
        {"application/pdf", "image/png", "image/jpeg", "image/webp"}
    )

    @property
    def allowed_origins(self) -> list[str]:
        raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        return [o.strip() for o in raw.split(",") if o.strip()]

    @property
    def api_key_configured(self) -> bool:
        return bool(self.sarvam_api_key) and self.sarvam_api_key != "your_sarvam_api_key_here"


settings = Settings()
