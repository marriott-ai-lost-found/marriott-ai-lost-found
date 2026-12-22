"""Validasi input sederhana namun konsisten."""
from __future__ import annotations

import io
import re
from datetime import date, datetime
from typing import Any

from PIL import Image, UnidentifiedImageError

from ..config import Config
from ..errors import bad_request

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^[0-9+\-()\s]{6,25}$")
ALLOWED_FORMATS = {"JPEG": ("image/jpeg", "jpg"), "PNG": ("image/png", "png"), "WEBP": ("image/webp", "webp")}


def require_fields(data: dict, fields: list[str]) -> None:
    missing = [f for f in fields if data.get(f) is None or str(data.get(f)).strip() == ""]
    if missing:
        raise bad_request(f"Field wajib belum diisi: {', '.join(missing)}", "validation_error", {"fields": missing})


def clean_str(data: dict, key: str, max_len: int = 500, required: bool = False) -> str | None:
    value = data.get(key)
    if value is None:
        if required:
            raise bad_request(f"{key} wajib diisi", "validation_error", {"fields": [key]})
        return None
    value = str(value).strip()
    if required and not value:
        raise bad_request(f"{key} wajib diisi", "validation_error", {"fields": [key]})
    if len(value) > max_len:
        raise bad_request(f"{key} maksimal {max_len} karakter", "validation_error", {"fields": [key]})
    return value or None


def parse_date(data: dict, key: str, required: bool = True, not_future: bool = False) -> str | None:
    raw = data.get(key)
    if raw is None or str(raw).strip() == "":
        if required:
            raise bad_request(f"{key} wajib diisi", "validation_error", {"fields": [key]})
        return None
    try:
        parsed = datetime.strptime(str(raw).strip()[:10], "%Y-%m-%d").date()
    except ValueError:
        raise bad_request(f"{key} harus berformat YYYY-MM-DD", "validation_error", {"fields": [key]})
    if not_future and parsed > date.today():
        raise bad_request(f"{key} tidak boleh di masa depan", "validation_error", {"fields": [key]})
    return parsed.isoformat()


def parse_int(data: dict, key: str, default: int, minimum: int = 1, maximum: int = 100) -> int:
    raw = data.get(key, default)
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, value))


def validate_email(value: str | None) -> str | None:
    if value is None or value == "":
        return None
    if not EMAIL_RE.match(value):
        raise bad_request("Format email tidak valid", "validation_error")
    return value


def validate_phone(value: str | None) -> str | None:
    if value is None or value == "":
        return None
    if not PHONE_RE.match(value):
        raise bad_request("Format nomor telepon tidak valid", "validation_error")
    return value


def validate_image(file_storage: Any) -> tuple[bytes, str, str]:
    """Validasi upload gambar: ukuran, MIME, isi file. Return (bytes, mime, ext)."""
    if file_storage is None or not getattr(file_storage, "filename", ""):
        raise bad_request("File gambar wajib diunggah", "validation_error", {"fields": ["image"]})
    data = file_storage.read()
    max_bytes = Config.MAX_UPLOAD_MB * 1024 * 1024
    if len(data) == 0:
        raise bad_request("File gambar kosong", "validation_error")
    if len(data) > max_bytes:
        raise bad_request(f"Ukuran gambar maksimal {Config.MAX_UPLOAD_MB} MB", "validation_error")
    try:
        img = Image.open(io.BytesIO(data))
        img.verify()
        fmt = (img.format or "").upper()
        img2 = Image.open(io.BytesIO(data))
        width, height = img2.size
    except (UnidentifiedImageError, OSError, ValueError):
        raise bad_request("File bukan gambar yang valid", "validation_error")
    if fmt not in ALLOWED_FORMATS:
        raise bad_request("Format gambar harus JPEG, PNG, atau WEBP", "validation_error")
    if width < 32 or height < 32:
        raise bad_request("Resolusi gambar terlalu kecil (minimal 32x32)", "validation_error")
    mime = ALLOWED_FORMATS[fmt][0]
    declared = (getattr(file_storage, "mimetype", "") or "").lower()
    if declared and declared not in Config.ALLOWED_IMAGE_MIME:
        raise bad_request("Tipe konten gambar tidak diizinkan", "validation_error")
    return data, mime, ALLOWED_FORMATS[fmt][1]


def is_uuid(value: Any) -> bool:
    import uuid as _uuid

    try:
        _uuid.UUID(str(value))
        return True
    except (ValueError, AttributeError, TypeError):
        return False
