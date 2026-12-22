"""Klien HTTP ke AI Matching Service."""
from __future__ import annotations

import requests

from ..config import Config
from ..errors import ApiError

DEFAULT_WEIGHTS = {"visual": Config.AI_VISUAL_WEIGHT, "text": Config.AI_TEXT_WEIGHT}
DEFAULT_THRESHOLDS = {"high": Config.AI_HIGH_THRESHOLD, "medium": Config.AI_MEDIUM_THRESHOLD}


def _post(path: str, payload: dict, timeout: int | None = None) -> dict:
    url = f"{Config.AI_SERVICE_URL}{path}"
    try:
        resp = requests.post(url, json=payload, timeout=timeout or Config.AI_TIMEOUT)
    except requests.RequestException as exc:
        raise ApiError(
            "AI Matching Service tidak dapat dihubungi. Pastikan service berjalan di port 8001.",
            503,
            "ai_unavailable",
            {"detail": str(exc)[:200]},
        )
    if resp.status_code >= 400:
        try:
            msg = resp.json().get("error", resp.text[:200])
        except Exception:
            msg = resp.text[:200]
        raise ApiError(f"AI Service error: {msg}", 502, "ai_error")
    return resp.json()


def health() -> dict | None:
    try:
        resp = requests.get(f"{Config.AI_SERVICE_URL}/health", timeout=5)
        return resp.json() if resp.status_code == 200 else None
    except requests.RequestException:
        return None


def embed_image_url(url: str) -> list[float]:
    return _post("/embed/image-url", {"url": url})["image_embedding"]


def embed_image_bytes(data: bytes, filename: str = "image.jpg", mime: str = "image/jpeg") -> list[float]:
    """Kirim byte gambar langsung ke AI service (dipakai saat upload untuk cache embedding)."""
    url = f"{Config.AI_SERVICE_URL}/embed/image"
    try:
        resp = requests.post(url, files={"file": (filename, data, mime)}, timeout=Config.AI_TIMEOUT)
    except requests.RequestException as exc:
        raise ApiError(
            "AI Matching Service tidak dapat dihubungi. Pastikan service berjalan di port 8001.",
            503,
            "ai_unavailable",
            {"detail": str(exc)[:200]},
        )
    if resp.status_code >= 400:
        raise ApiError(f"AI Service error: {resp.text[:200]}", 502, "ai_error")
    return resp.json()["image_embedding"]


def embed_text(text: str) -> list[float]:
    return _post("/embed/text", {"texts": [text]})["embeddings"][0]


def score(
    lost: dict,
    candidates: list[dict],
    weights: dict | None = None,
    thresholds: dict | None = None,
) -> list[dict]:
    payload = {
        "lost": lost,
        "candidates": candidates,
        "weights": weights or DEFAULT_WEIGHTS,
        "thresholds": thresholds or DEFAULT_THRESHOLDS,
    }
    return _post("/score", payload)["results"]
