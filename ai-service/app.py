"""Marriott AI Lost & Found — AI Matching Service (Flask).

Endpoints:
  GET  /health
  GET  /config
  POST /embed/image        multipart file  -> image embedding (CLIP)
  POST /embed/image-url    {url}           -> image embedding (CLIP)
  POST /embed/text         {texts: [...]}  -> text embeddings (multilingual ST)
  POST /embed/item         {image_url?, text} -> keduanya
  POST /score              {lost, candidates, weights?, thresholds?} -> skor
  POST /match              {lost, candidates, weights?, thresholds?} -> embed + skor
"""
from __future__ import annotations

import hashlib
import io
import os
import time
from collections import OrderedDict

import requests
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image

from matching.engine import (
    DEFAULT_THRESHOLDS,
    DEFAULT_WEIGHTS,
    classify,
    combined_score,
    item_text,
    normalize_weights,
    score_candidates,
    cosine_similarity,
    similarity_to_percent,
)
from models.registry import CLIP_MODEL_NAME, TEXT_MODEL_NAME, registry

app = Flask(__name__)
CORS(app)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024  # 8 MB

# Cache embedding gambar di memori berdasarkan SHA-256 byte gambar.
_IMAGE_CACHE: "OrderedDict[str, list[float]]" = OrderedDict()
_IMAGE_CACHE_MAX = 512


def _image_embedding(data: bytes) -> list[float]:
    digest = hashlib.sha256(data).hexdigest()
    if digest in _IMAGE_CACHE:
        _IMAGE_CACHE.move_to_end(digest)
        return _IMAGE_CACHE[digest]
    vec = registry.embed_image_bytes(data)
    _IMAGE_CACHE[digest] = vec
    while len(_IMAGE_CACHE) > _IMAGE_CACHE_MAX:
        _IMAGE_CACHE.popitem(last=False)
    return vec


def _download_image(url: str, timeout: int = 20) -> bytes:
    resp = requests.get(url, timeout=timeout, headers={"User-Agent": "MarriottAI-Matching/1.0"})
    resp.raise_for_status()
    data = resp.content
    try:
        Image.open(io.BytesIO(data)).verify()
    except Exception as exc:  # pragma: no cover
        raise ValueError(f"URL bukan gambar valid: {exc}") from exc
    return data


def _weights_from(payload: dict) -> dict:
    raw = payload.get("weights") or {}
    return normalize_weights(
        {
            "visual": raw.get("visual", DEFAULT_WEIGHTS["visual"]),
            "text": raw.get("text", DEFAULT_WEIGHTS["text"]),
        }
    )


def _thresholds_from(payload: dict) -> dict:
    raw = payload.get("thresholds") or {}
    return {
        "high": float(raw.get("high", DEFAULT_THRESHOLDS["high"])),
        "medium": float(raw.get("medium", DEFAULT_THRESHOLDS["medium"])),
    }


@app.get("/health")
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "marriott-ai-matching",
            "clip_model": CLIP_MODEL_NAME,
            "text_model": TEXT_MODEL_NAME,
            "models_loaded": registry._clip_model is not None and registry._text_model is not None,
        }
    )


@app.get("/config")
def config():
    return jsonify(
        {
            "clip_model": CLIP_MODEL_NAME,
            "text_model": TEXT_MODEL_NAME,
            "default_weights": DEFAULT_WEIGHTS,
            "default_thresholds": DEFAULT_THRESHOLDS,
            "image_cache_size": len(_IMAGE_CACHE),
        }
    )


@app.post("/warmup")
def warmup():
    started = time.time()
    registry.warm_up()
    return jsonify({"status": "ok", "loaded_in_seconds": round(time.time() - started, 2)})


@app.post("/embed/image")
def embed_image():
    if "file" not in request.files:
        return jsonify({"error": "Field 'file' wajib diisi"}), 400
    data = request.files["file"].read()
    if not data:
        return jsonify({"error": "File kosong"}), 400
    try:
        vec = _image_embedding(data)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"model": CLIP_MODEL_NAME, "image_embedding": vec, "dim": len(vec)})


@app.post("/embed/image-url")
def embed_image_url():
    payload = request.get_json(silent=True) or {}
    url = payload.get("url")
    if not url:
        return jsonify({"error": "Field 'url' wajib diisi"}), 400
    try:
        data = _download_image(url)
        vec = _image_embedding(data)
    except Exception as exc:
        return jsonify({"error": f"Gagal memproses gambar: {exc}"}), 400
    return jsonify({"model": CLIP_MODEL_NAME, "image_embedding": vec, "dim": len(vec)})


@app.post("/embed/text")
def embed_text():
    payload = request.get_json(silent=True) or {}
    texts = payload.get("texts")
    if not isinstance(texts, list) or not texts:
        return jsonify({"error": "Field 'texts' harus berupa list tidak kosong"}), 400
    try:
        vecs = registry.embed_texts([str(t) for t in texts])
    except Exception as exc:
        return jsonify({"error": f"Gagal memproses teks: {exc}"}), 500
    return jsonify({"model": TEXT_MODEL_NAME, "embeddings": vecs, "dim": len(vecs[0])})


@app.post("/embed/item")
def embed_item():
    payload = request.get_json(silent=True) or {}
    text = payload.get("text") or item_text(payload)
    if not text or not str(text).strip():
        return jsonify({"error": "Teks item kosong"}), 400
    out: dict = {
        "image_model": None,
        "text_model": TEXT_MODEL_NAME,
        "image_embedding": None,
        "text_embedding": registry.embed_texts([str(text)])[0],
    }
    url = payload.get("image_url")
    if url:
        try:
            out["image_embedding"] = _image_embedding(_download_image(url))
            out["image_model"] = CLIP_MODEL_NAME
        except Exception as exc:
            return jsonify({"error": f"Gagal memproses gambar: {exc}"}), 400
    return jsonify(out)


@app.post("/score")
def score():
    payload = request.get_json(silent=True) or {}
    lost = payload.get("lost") or {}
    candidates = payload.get("candidates") or []
    if not isinstance(candidates, list):
        return jsonify({"error": "Field 'candidates' harus berupa list"}), 400
    if not lost.get("image_embedding") and not lost.get("text_embedding"):
        return jsonify({"error": "Minimal satu embedding pada 'lost' wajib diisi"}), 400
    try:
        weights = _weights_from(payload)
        thresholds = _thresholds_from(payload)
        results = score_candidates(lost, candidates, weights, thresholds)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"weights": weights, "thresholds": thresholds, "results": results})


@app.post("/match")
def match():
    """Convenience endpoint: unduh gambar & embed lalu hitung skor."""
    payload = request.get_json(silent=True) or {}
    lost = payload.get("lost") or {}
    candidates = payload.get("candidates") or []
    if not isinstance(candidates, list) or not candidates:
        return jsonify({"error": "Field 'candidates' minimal berisi 1 item"}), 400
    try:
        weights = _weights_from(payload)
        thresholds = _thresholds_from(payload)
        lost_text = lost.get("text") or item_text(lost)
        lost_emb = {"text_embedding": registry.embed_texts([lost_text])[0] if lost_text else None}
        if lost.get("image_url"):
            lost_emb["image_embedding"] = _image_embedding(_download_image(lost["image_url"]))
        texts = [c.get("text") or item_text(c) for c in candidates]
        text_vecs = registry.embed_texts(texts)
        prepared = []
        for c, tvec in zip(candidates, text_vecs):
            emb = {"id": c.get("id"), "text_embedding": tvec}
            if c.get("image_url"):
                try:
                    emb["image_embedding"] = _image_embedding(_download_image(c["image_url"]))
                except Exception:
                    emb["image_embedding"] = None
            prepared.append(emb)
        results = score_candidates(lost_emb, prepared, weights, thresholds)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:  # pragma: no cover
        return jsonify({"error": f"Matching gagal: {exc}"}), 500
    return jsonify({"weights": weights, "thresholds": thresholds, "results": results})


@app.errorhandler(413)
def too_large(_e):
    return jsonify({"error": "Ukuran file melebihi 8 MB"}), 413


if __name__ == "__main__":
    port = int(os.getenv("AI_SERVICE_PORT", "8001"))
    app.run(host="127.0.0.1", port=port, debug=False, threaded=True)
