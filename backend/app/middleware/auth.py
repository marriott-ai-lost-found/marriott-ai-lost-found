"""Verifikasi JWT Supabase Auth & otorisasi berbasis role (server-side)."""
from __future__ import annotations

import hashlib
import threading
import time
from functools import wraps
from typing import Callable

import requests
from flask import g, request

from ..config import Config
from ..db import row
from ..errors import forbidden, unauthorized

_cache: dict[str, tuple[float, dict]] = {}
_cache_lock = threading.Lock()
_CACHE_TTL = 8.0  # detik; sesi & perubahan role cepat terdeteksi


def _verify_with_supabase(token: str) -> dict | None:
    if not Config.SUPABASE_URL or not Config.SUPABASE_ANON_KEY:
        raise RuntimeError("SUPABASE_URL / SUPABASE_ANON_KEY belum dikonfigurasi")
    try:
        resp = requests.get(
            f"{Config.SUPABASE_URL}/auth/v1/user",
            headers={"apikey": Config.SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"},
            timeout=12,
        )
    except requests.RequestException as exc:
        raise RuntimeError(f"Tidak dapat menghubungi Supabase Auth: {exc}") from exc
    if resp.status_code != 200:
        return None
    return resp.json()


def load_user(token: str) -> dict:
    key = hashlib.sha256(token.encode()).hexdigest()
    now = time.time()
    with _cache_lock:
        cached = _cache.get(key)
        if cached and cached[0] > now:
            return cached[1]
    auth_user = _verify_with_supabase(token)
    if not auth_user or not auth_user.get("id"):
        raise unauthorized()
    from ..db import fetch_one

    profile = fetch_one(
        """select p.id, p.full_name, p.email, p.phone, p.role, p.property_id,
                  pr.property_name, pr.property_code, pr.country, pr.timezone
           from public.profiles p
           left join public.properties pr on pr.id = p.property_id
           where p.id = %s""",
        (auth_user["id"],),
    )
    if not profile:
        raise unauthorized("Profil pengguna tidak ditemukan")
    user = row(profile)
    user["email"] = user.get("email") or auth_user.get("email")
    user["role"] = str(user["role"])
    with _cache_lock:
        _cache[key] = (now + _CACHE_TTL, user)
    return user


def invalidate_auth_cache() -> None:
    with _cache_lock:
        _cache.clear()


def require_auth(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            raise unauthorized("Header Authorization Bearer token wajib disertakan")
        token = header[7:].strip()
        if not token:
            raise unauthorized()
        g.user = load_user(token)
        g.token = token
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*roles: str):
    def decorator(fn: Callable):
        @wraps(fn)
        @require_auth
        def wrapper(*args, **kwargs):
            if g.user["role"] not in roles:
                raise forbidden()
            return fn(*args, **kwargs)

        return wrapper

    return decorator
