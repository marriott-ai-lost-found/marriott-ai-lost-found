"""Akun tamu internal ("walk-in") untuk alur laporan tamu tanpa akun.

Backend memakai sesi Supabase Auth milik akun ini (role guest, dikonfigurasi lewat
PUBLIC_GUEST_EMAIL / PUBLIC_GUEST_PASSWORD) hanya untuk mengunggah foto laporan tamu
dan membuat signed URL; token tidak pernah dikirim ke browser.
"""
from __future__ import annotations

import threading
import time

import requests

from ..config import Config
from ..errors import ApiError

_lock = threading.Lock()
_session: dict = {"token": None, "user_id": None, "email": None, "expires_at": 0.0}


def _login() -> dict:
    if not Config.PUBLIC_GUEST_EMAIL or not Config.PUBLIC_GUEST_PASSWORD:
        raise ApiError(
            "Layanan lapor tamu tanpa akun belum dikonfigurasi di server (PUBLIC_GUEST_EMAIL/PASSWORD).",
            503,
            "public_guest_unavailable",
        )
    try:
        resp = requests.post(
            f"{Config.SUPABASE_URL}/auth/v1/token?grant_type=password",
            headers={"apikey": Config.SUPABASE_ANON_KEY, "Content-Type": "application/json"},
            json={"email": Config.PUBLIC_GUEST_EMAIL, "password": Config.PUBLIC_GUEST_PASSWORD},
            timeout=20,
        )
    except requests.RequestException as exc:
        raise ApiError(f"Tidak dapat menghubungi Supabase Auth: {exc}", 503, "auth_unavailable")
    if resp.status_code != 200:
        raise ApiError(
            "Akun tamu internal gagal masuk. Periksa PUBLIC_GUEST_EMAIL / PUBLIC_GUEST_PASSWORD.",
            503,
            "public_guest_unavailable",
            {"detail": resp.text[:200]},
        )
    data = resp.json()
    token = data.get("access_token")
    user = data.get("user") or {}
    if not token or not user.get("id"):
        raise ApiError("Respons Supabase Auth tidak lengkap", 502, "auth_error")
    expires_in = float(data.get("expires_in") or 3600)
    return {
        "token": token,
        "user_id": str(user["id"]),
        "email": user.get("email") or Config.PUBLIC_GUEST_EMAIL,
        "expires_at": time.time() + max(30.0, expires_in - 120.0),
    }


def get_session(force: bool = False) -> dict:
    with _lock:
        if not force and _session["token"] and _session["expires_at"] > time.time():
            return dict(_session)
        fresh = _login()
        _session.update(fresh)
        return dict(_session)


def walkin_token(force: bool = False) -> str:
    return get_session(force=force)["token"]


def walkin_user_id(force: bool = False) -> str:
    return get_session(force=force)["user_id"]


def reset_cache() -> None:
    with _lock:
        _session.update({"token": None, "user_id": None, "email": None, "expires_at": 0.0})
