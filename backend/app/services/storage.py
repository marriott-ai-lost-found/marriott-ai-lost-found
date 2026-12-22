"""Supabase Storage (private buckets) — operasi memakai JWT user yang berwenang.

Denyut otorisasi tetap diperiksa oleh Storage RLS policies. Bila service role key
tersedia di backend, operasi sistem dapat memakai `use_service=True`.
"""
from __future__ import annotations

from urllib.parse import quote

import requests

from ..config import Config
from ..errors import ApiError


def _headers(token: str | None = None, content_type: str | None = None, use_service: bool = False) -> dict:
    key = Config.SUPABASE_SERVICE_ROLE_KEY if use_service and Config.SUPABASE_SERVICE_ROLE_KEY else Config.SUPABASE_ANON_KEY
    headers = {"apikey": key}
    if use_service and Config.SUPABASE_SERVICE_ROLE_KEY:
        headers["Authorization"] = f"Bearer {Config.SUPABASE_SERVICE_ROLE_KEY}"
    elif token:
        headers["Authorization"] = f"Bearer {token}"
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def _url(path: str) -> str:
    return f"{Config.SUPABASE_URL}/storage/v1{path}"


def upload_object(bucket: str, object_path: str, data: bytes, content_type: str, token: str | None) -> str:
    """Upload objek ke bucket private. Return object path."""
    try:
        resp = requests.post(
            _url(f"/object/{bucket}/{quote(object_path)}"),
            headers=_headers(token=token, content_type=content_type),
            data=data,
            timeout=45,
        )
    except requests.RequestException as exc:
        raise ApiError(f"Gagal menghubungi Supabase Storage: {exc}", 502, "storage_unavailable")
    if resp.status_code not in (200, 201):
        raise ApiError(
            f"Upload gambar ditolak Storage ({resp.status_code})",
            502,
            "storage_upload_failed",
            {"detail": resp.text[:300]},
        )
    return object_path


def create_signed_url(bucket: str, object_path: str, token: str | None, expires_in: int | None = None) -> str | None:
    """Signed URL sementara; None bila objek tidak ada / tidak diizinkan."""
    if not object_path:
        return None
    ttl = expires_in or Config.SIGNED_URL_TTL
    try:
        resp = requests.post(
            _url(f"/object/sign/{bucket}/{quote(object_path)}"),
            headers=_headers(token=token, content_type="application/json"),
            json={"expiresIn": ttl},
            timeout=20,
        )
    except requests.RequestException:
        return None
    if resp.status_code != 200:
        return None
    signed = resp.json().get("signedURL")
    if not signed:
        return None
    if signed.startswith("http"):
        return signed
    return f"{Config.SUPABASE_URL}/storage/v1{signed}"


def create_signed_urls(bucket: str, object_paths: list[str | None], token: str | None, expires_in: int | None = None) -> dict[str, str]:
    """Batch signed URL: satu panggilan HTTP untuk banyak objek (fallback ke per-objek bila gagal)."""
    unique = [p for p in dict.fromkeys(object_paths) if p]
    result: dict[str, str] = {}
    if not unique:
        return result
    ttl = expires_in or Config.SIGNED_URL_TTL
    try:
        resp = requests.post(
            _url(f"/object/sign/{bucket}"),
            headers=_headers(token=token, content_type="application/json"),
            json={"expiresIn": ttl, "paths": unique},
            timeout=25,
        )
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, list):
                for item in data:
                    path = item.get("path")
                    signed = item.get("signedURL")
                    if path in unique and signed and not item.get("error"):
                        result[path] = signed if signed.startswith("http") else f"{Config.SUPABASE_URL}/storage/v1{signed}"
    except (requests.RequestException, ValueError):
        pass
    for path in unique:
        if path not in result:
            url = create_signed_url(bucket, path, token, ttl)
            if url:
                result[path] = url
    return result


def download_object(bucket: str, object_path: str, token: str | None) -> bytes | None:
    if not object_path:
        return None
    try:
        resp = requests.get(
            _url(f"/object/authenticated/{bucket}/{quote(object_path)}"),
            headers=_headers(token=token),
            timeout=40,
        )
    except requests.RequestException:
        return None
    if resp.status_code != 200:
        return None
    return resp.content


def delete_object(bucket: str, object_path: str, token: str | None) -> bool:
    try:
        resp = requests.delete(_url(f"/object/{bucket}/{quote(object_path)}"), headers=_headers(token=token), timeout=20)
        return resp.status_code in (200, 204)
    except requests.RequestException:
        return False
