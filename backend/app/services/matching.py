"""Orkestrasi AI matching: cache embedding, skor, simpan match_results, notifikasi."""
from __future__ import annotations

import hashlib
import json
import logging

from ..config import Config
from ..db import get_conn, rows
from ..errors import ApiError, not_found
from . import ai_client, storage
from .audit import add_audit, add_notification

logger = logging.getLogger(__name__)
TOP_N = 6
_MISSING = object()


def _text_of(item: dict) -> str:
    parts = [
        item.get("item_name"),
        item.get("category"),
        item.get("color"),
        item.get("brand"),
        item.get("description"),
    ]
    return ". ".join(str(p).strip() for p in parts if p and str(p).strip())


def _sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def precompute_embeddings(
    kind: str,
    item_id: str,
    item: dict,
    image_bytes: bytes | None = None,
    mime: str | None = None,
) -> None:
    """Hitung & simpan embedding saat item dibuat/diunggah (best-effort, tidak menggagalkan upload).

    Dengan cache ini, guest dapat menjalankan AI matching atas foto barang temuan di properti
    lain tanpa perlu hak baca Storage lintas properti.
    """
    id_col = "lost_report_id" if kind == "lost" else "found_item_id"
    text = _text_of(item)
    if not text.strip():
        return
    try:
        text_emb = ai_client.embed_text(text)
    except ApiError:
        return
    image_emb, image_model = None, None
    if image_bytes:
        try:
            image_emb = ai_client.embed_image_bytes(image_bytes, filename=f"{item_id}.jpg", mime=mime or "image/jpeg")
            image_model = "clip"
        except ApiError:
            image_emb = None
    image_sha = item.get("image_url") if image_emb else None
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""insert into public.item_embeddings
                        ({id_col}, text_embedding, text_sha256, image_embedding, image_sha256, image_model, text_model)
                        values (%s, %s::jsonb, %s, %s::jsonb, %s, %s, %s)
                        on conflict ({id_col}) do update set
                            text_embedding = excluded.text_embedding, text_sha256 = excluded.text_sha256,
                            image_embedding = coalesce(excluded.image_embedding, public.item_embeddings.image_embedding),
                            image_sha256 = coalesce(excluded.image_sha256, public.item_embeddings.image_sha256),
                            image_model = coalesce(excluded.image_model, public.item_embeddings.image_model),
                            text_model = excluded.text_model""",
                    (
                        item_id,
                        json.dumps(text_emb),
                        _sha(text),
                        json.dumps(image_emb) if image_emb else None,
                        image_sha,
                        image_model,
                        "multilingual-minilm",
                    ),
                )
    except Exception as exc:  # noqa: BLE001 — cache bersifat opsional
        logger.warning("precompute_embeddings(%s, %s) gagal: %s", kind, item_id, exc)


def _ensure_embeddings(cur, kind: str, item: dict, token: str, bucket: str, cached: object = _MISSING) -> dict:
    """kind: 'lost' | 'found'. Mengembalikan dict embedding (image & text).

    `cached` dapat diisi hasil prefetch (dict atau None) untuk menghindari query berulang.
    """
    id_col = "lost_report_id" if kind == "lost" else "found_item_id"
    item_id = item["id"]
    text = _text_of(item)
    text_sha = _sha(text)
    if cached is _MISSING:
        cur.execute(f"select * from public.item_embeddings where {id_col} = %s", (item_id,))
        found = cur.fetchone()
        cached = dict(found) if found else None
    cached = cached if isinstance(cached, dict) else None

    image_emb = cached["image_embedding"] if cached else None
    image_sha = cached["image_sha256"] if cached else None
    text_emb = cached["text_embedding"] if cached else None
    text_sha_old = cached["text_sha256"] if cached else None
    image_model = cached["image_model"] if cached else None
    dirty = False

    if not text_emb or text_sha_old != text_sha:
        text_emb = ai_client.embed_text(text)
        text_sha_old = text_sha
        dirty = True

    image_url_path = item.get("image_url")
    if image_url_path and (not image_emb or image_sha != image_url_path):
        signed = storage.create_signed_url(bucket, image_url_path, token)
        if signed:
            try:
                image_emb = ai_client.embed_image_url(signed)
                image_sha = image_url_path
                image_model = "clip"
                dirty = True
            except ApiError:
                image_emb = image_emb or None

    if dirty:
        if cached:
            cur.execute(
                f"""update public.item_embeddings
                    set text_embedding = %s::jsonb, text_sha256 = %s,
                        image_embedding = %s::jsonb, image_sha256 = %s,
                        image_model = %s, text_model = %s
                    where {id_col} = %s""",
                (
                    json.dumps(text_emb),
                    text_sha,
                    json.dumps(image_emb) if image_emb else None,
                    image_sha,
                    image_model,
                    cached.get("text_model"),
                    item_id,
                ),
            )
        else:
            cur.execute(
                f"""insert into public.item_embeddings
                    ({id_col}, text_embedding, text_sha256, image_embedding, image_sha256, image_model, text_model)
                    values (%s, %s::jsonb, %s, %s::jsonb, %s, %s, %s)""",
                (
                    item_id,
                    json.dumps(text_emb),
                    text_sha,
                    json.dumps(image_emb) if image_emb else None,
                    image_sha,
                    image_model,
                    "multilingual-minilm",
                ),
            )
    return {"image_embedding": image_emb, "text_embedding": text_emb}


def get_effective_weights(weights: dict | None = None) -> dict:
    w = weights or {"visual": Config.AI_VISUAL_WEIGHT, "text": Config.AI_TEXT_WEIGHT}
    wv, wt = float(w["visual"]), float(w["text"])
    total = wv + wt
    if wv < 0 or wt < 0 or total <= 0:
        raise ApiError("Bobot AI tidak valid", 400, "invalid_weights")
    return {"visual": round(wv / total, 4), "text": round(wt / total, 4)}


def run_matching(report_id: str, user: dict, token: str, weights: dict | None = None, thresholds: dict | None = None) -> dict:
    """Jalankan matching untuk satu lost report terhadap seluruh found item lintas properti."""
    weights = get_effective_weights(weights)
    thresholds = thresholds or {"high": Config.AI_HIGH_THRESHOLD, "medium": Config.AI_MEDIUM_THRESHOLD}
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("select * from public.lost_reports where id = %s", (report_id,))
            report = cur.fetchone()
            if not report:
                raise not_found("Laporan kehilangan tidak ditemukan")
            report = dict(report)

            cur.execute(
                """select * from public.found_items
                   where status in ('stored','matched','claim_pending')
                   order by created_at desc limit 200"""
            )
            candidates = [dict(r) for r in cur.fetchall()]

            if not candidates:
                return {"lost_report_id": report_id, "results": [], "weights": weights, "thresholds": thresholds, "message": "Belum ada barang temuan untuk dibandingkan"}

            # Prefetch cache embedding seluruh kandidat dalam satu query.
            cand_ids = [c["id"] for c in candidates]
            cur.execute(
                "select * from public.item_embeddings where found_item_id = any(%s::uuid[])",
                (cand_ids,),
            )
            cache_map = {r["found_item_id"]: dict(r) for r in cur.fetchall()}

            lost_emb = _ensure_embeddings(cur, "lost", report, token, "lost-item-images")

            cand_embs = []
            for c in candidates:
                emb = _ensure_embeddings(cur, "found", c, token, "found-item-images", cached=cache_map.get(c["id"]))
                cand_embs.append(
                    {
                        "id": str(c["id"]),
                        "image_embedding": emb["image_embedding"],
                        "text_embedding": emb["text_embedding"],
                    }
                )

            scored = ai_client.score(
                {"image_embedding": lost_emb["image_embedding"], "text_embedding": lost_emb["text_embedding"]},
                cand_embs,
                weights,
                thresholds,
            )
            scored = [s for s in scored if s.get("combined_similarity") is not None]
            top = scored[:TOP_N]

            # Batch upsert hasil teratas dalam satu round-trip.
            if top:
                values_sql = ", ".join(["(%s::uuid, %s::uuid, %s, %s, %s, %s)"] * len(top))
                params: list = []
                for s in top:
                    params.extend([
                        report_id,
                        s["id"],
                        s.get("visual_similarity"),
                        s.get("text_similarity"),
                        s.get("combined_similarity"),
                        s.get("match_level"),
                    ])
                cur.execute(
                    f"""insert into public.match_results
                        (lost_report_id, found_item_id, visual_similarity, text_similarity, combined_similarity, match_level)
                       values {values_sql}
                       on conflict (lost_report_id, found_item_id) do update
                       set visual_similarity = excluded.visual_similarity,
                           text_similarity = excluded.text_similarity,
                           combined_similarity = excluded.combined_similarity,
                           match_level = excluded.match_level""",
                    params,
                )
            top_ids = [s["id"] for s in top]
            if top_ids:
                cur.execute(
                    """delete from public.match_results
                       where lost_report_id = %s and review_status = 'pending'
                         and not (found_item_id = any(%s::uuid[]))""",
                    (report_id, top_ids),
                )
            else:
                cur.execute(
                    "delete from public.match_results where lost_report_id = %s and review_status = 'pending'",
                    (report_id,),
                )

            best = top[0] if top else None
            has_potential = any(s["match_level"] in ("high", "medium") for s in top)
            old_status = str(report["status"])
            if old_status in ("submitted", "matching", "match_found"):
                new_status = "match_found" if has_potential else "submitted"
                cur.execute(
                    "update public.lost_reports set status = %s where id = %s",
                    (new_status, report_id),
                )

            # Notifikasi "potential match found" (sekali per laporan; laporan tamu tanpa akun tidak punya inbox)
            if has_potential and old_status in ("submitted", "matching") and not report.get("is_anonymous"):
                cur.execute(
                    """select 1 from public.notifications
                       where related_report_id = %s and notification_type = 'potential_match' limit 1""",
                    (report_id,),
                )
                if not cur.fetchone():
                    add_notification(
                        cur,
                        report["guest_id"],
                        "Potential match found",
                        f"AI menemukan kandidat barang mirip untuk laporan {report['report_code']} "
                        f"(skor tertinggi {best['combined_similarity']}%). Menunggu peninjauan petugas.",
                        "potential_match",
                        report_id,
                    )

            add_audit(
                cur,
                user["id"],
                "run_ai_matching",
                "match_results",
                report_id,
                {"lost_report_id": report_id, "candidates": len(candidates), "saved": len(top), "weights": weights, "best_score": best["combined_similarity"] if best else None},
            )

    return {
        "lost_report_id": report_id,
        "weights": weights,
        "thresholds": thresholds,
        "results": rows(top),
    }
