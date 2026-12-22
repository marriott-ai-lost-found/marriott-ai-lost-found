"""Matching engine: cosine similarity + weighted combined score (PRD FR-06)."""
from __future__ import annotations

from typing import Any, Iterable, Sequence

import numpy as np

DEFAULT_WEIGHTS = {"visual": 0.6, "text": 0.4}
DEFAULT_THRESHOLDS = {"high": 85.0, "medium": 65.0}


def cosine_similarity(a: Sequence[float] | None, b: Sequence[float] | None) -> float | None:
    """Cosine similarity dua vektor; None bila salah satu tidak tersedia."""
    if a is None or b is None:
        return None
    va = np.asarray(a, dtype="float64")
    vb = np.asarray(b, dtype="float64")
    if va.shape != vb.shape or va.size == 0:
        return None
    na = float(np.linalg.norm(va))
    nb = float(np.linalg.norm(vb))
    if na == 0 or nb == 0:
        return None
    return float(np.clip(np.dot(va, vb) / (na * nb), -1.0, 1.0))


def similarity_to_percent(value: float | None) -> float | None:
    """Konversi cosine similarity ke skala 0–100 (dibulatkan 2 desimal)."""
    if value is None:
        return None
    return round(max(0.0, min(1.0, value)) * 100.0, 2)


def combined_score(
    visual: float | None,
    text: float | None,
    weights: dict[str, float] | None = None,
) -> float | None:
    """Combined = wv*visual + wt*text (skala 0–100).

    Bila salah satu modalitas tidak tersedia (mis. foto tidak ada), bobot
    dinormalisasi ulang ke modalitas yang tersedia agar skor tetap bermakna.
    """
    w = {**DEFAULT_WEIGHTS, **(weights or {})}
    wv, wt = float(w["visual"]), float(w["text"])
    if wv < 0 or wt < 0 or (wv + wt) <= 0:
        raise ValueError("Bobot harus >= 0 dan total > 0")
    total_w = wv + wt
    wv, wt = wv / total_w, wt / total_w
    if visual is None and text is None:
        return None
    if visual is None:
        return round(text, 2)  # type: ignore[arg-type]
    if text is None:
        return round(visual, 2)
    return round(wv * visual + wt * text, 2)


def classify(score: float | None, thresholds: dict[str, float] | None = None) -> str:
    """high: >= high; medium: >= medium; selain itu low."""
    t = {**DEFAULT_THRESHOLDS, **(thresholds or {})}
    if score is None:
        return "low"
    if score >= float(t["high"]):
        return "high"
    if score >= float(t["medium"]):
        return "medium"
    return "low"


def normalize_weights(weights: dict[str, float] | None) -> dict[str, float]:
    w = {**DEFAULT_WEIGHTS, **(weights or {})}
    wv, wt = float(w["visual"]), float(w["text"])
    if wv < 0 or wt < 0 or (wv + wt) <= 0:
        raise ValueError("Bobot harus >= 0 dan total > 0")
    total = wv + wt
    return {"visual": round(wv / total, 4), "text": round(wt / total, 4)}


def score_candidates(
    lost: dict[str, Any],
    candidates: Iterable[dict[str, Any]],
    weights: dict[str, float] | None = None,
    thresholds: dict[str, float] | None = None,
) -> list[dict[str, Any]]:
    """Hitung skor untuk setiap kandidat.

    Input:
      lost = {"image_embedding": [...], "text_embedding": [...]}
      candidates = [{"id": ..., "image_embedding": [...], "text_embedding": [...]}]
    Output terurut menurun berdasarkan combined_score.
    """
    w = normalize_weights(weights)
    results: list[dict[str, Any]] = []
    for c in candidates:
        visual = similarity_to_percent(
            cosine_similarity(lost.get("image_embedding"), c.get("image_embedding"))
        )
        text = similarity_to_percent(
            cosine_similarity(lost.get("text_embedding"), c.get("text_embedding"))
        )
        combined = combined_score(visual, text, w)
        results.append(
            {
                "id": c.get("id"),
                "visual_similarity": visual,
                "text_similarity": text,
                "combined_similarity": combined,
                "match_level": classify(combined, thresholds),
            }
        )
    results.sort(key=lambda r: (r["combined_similarity"] is None, -(r["combined_similarity"] or 0)))
    for i, r in enumerate(results, start=1):
        r["rank"] = i
    return results


def item_text(item: dict[str, Any]) -> str:
    """Gabungkan atribut barang menjadi satu deskripsi untuk embedding teks."""
    parts = [
        item.get("item_name"),
        item.get("category"),
        item.get("color"),
        item.get("brand"),
        item.get("description"),
    ]
    return ". ".join(str(p).strip() for p in parts if p and str(p).strip())
