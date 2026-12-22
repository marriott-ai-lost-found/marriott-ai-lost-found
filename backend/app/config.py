"""Konfigurasi backend dari environment / .env root proyek."""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]
load_dotenv(ROOT_DIR / ".env", override=False)


class Config:
    SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
    SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
    SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    DATABASE_URL = os.getenv("DATABASE_URL", "")

    # Akun tamu internal (role guest) untuk laporan tamu tanpa akun: unggah foto & signed URL.
    # Nama lama PUBLIC_GUEST_* tetap didukung agar konfigurasi lokal lama tidak rusak.
    PUBLIC_GUEST_EMAIL = os.getenv("GUEST_EMAIL") or os.getenv("PUBLIC_GUEST_EMAIL", "")
    PUBLIC_GUEST_PASSWORD = os.getenv("GUEST_PASSWORD") or os.getenv("PUBLIC_GUEST_PASSWORD", "")

    AI_SERVICE_URL = os.getenv("AI_SERVICE_URL", "http://127.0.0.1:8001").rstrip("/")
    AI_TIMEOUT = int(os.getenv("AI_TIMEOUT", "180"))

    # Bobot & ambang AI (dapat dikonfigurasi untuk evaluasi — PRD FR-06)
    AI_VISUAL_WEIGHT = float(os.getenv("AI_VISUAL_WEIGHT", "0.6"))
    AI_TEXT_WEIGHT = float(os.getenv("AI_TEXT_WEIGHT", "0.4"))
    AI_HIGH_THRESHOLD = float(os.getenv("AI_HIGH_THRESHOLD", "85"))
    AI_MEDIUM_THRESHOLD = float(os.getenv("AI_MEDIUM_THRESHOLD", "65"))

    MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "5"))
    ALLOWED_IMAGE_MIME = {"image/jpeg", "image/png", "image/webp"}
    SIGNED_URL_TTL = int(os.getenv("SIGNED_URL_TTL", "600"))

    BACKEND_HOST = os.getenv("BACKEND_HOST", "127.0.0.1")
    BACKEND_PORT = int(os.getenv("BACKEND_PORT", "5000"))
    CORS_ORIGINS = [
        o.strip()
        for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if o.strip()
    ]
