from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, conflict, forbidden, not_found
from ..middleware.auth import require_roles
from ..services import storage
from ..services.audit import add_audit, add_notification
from ..utils.validation import is_uuid, parse_int

bp = Blueprint("matches", __name__, url_prefix="/matches")


def _get_match(match_id: str) -> dict:
    if not is_uuid(match_id):
        raise not_found("Hasil matching tidak ditemukan")
    m = fetch_one("select * from public.match_results where id = %s", (match_id,))
    if not m:
        raise not_found("Hasil matching tidak ditemukan")
    return m


def _serialize(items: list[dict], token: str) -> None:
    found_urls = storage.create_signed_urls("found-item-images", [m.get("found_image_path") for m in items], token)
    lost_urls = storage.create_signed_urls("lost-item-images", [m.get("lost_image_path") for m in items], token)
    for m in items:
        m["found_image_url"] = found_urls.get(m.get("found_image_path")) if m.get("found_image_path") else None
        m["lost_image_url"] = lost_urls.get(m.get("lost_image_path")) if m.get("lost_image_path") else None


@bp.get("")
@require_roles("admin", "housekeeping", "global_manager")
def list_matches():
    user = g.user
    where, params = ["1=1"], []
    if user["role"] in ("admin", "housekeeping"):
        where.append("(lr.property_id = %s or fi.property_id = %s)")
        params.extend([user["property_id"], user["property_id"]])
    else:
        pid = request.args.get("property_id")
        if pid and is_uuid(pid):
            where.append("(lr.property_id = %s or fi.property_id = %s)")
            params.extend([pid, pid])
    review_status = request.args.get("review_status")
    if review_status:
        if review_status not in ("pending", "approved", "rejected"):
            raise bad_request("review_status tidak valid")
        where.append("mr.review_status = %s")
        params.append(review_status)
    match_level = request.args.get("match_level")
    if match_level:
        if match_level not in ("high", "medium", "low"):
            raise bad_request("match_level tidak valid")
        where.append("mr.match_level = %s")
        params.append(match_level)
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(lr.item_name ilike %s or lr.report_code ilike %s or fi.item_name ilike %s or fi.item_code ilike %s)")
        params.extend([f"%{search}%"] * 4)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 10, 1, 100)
    base = """from public.match_results mr
              join public.lost_reports lr on lr.id = mr.lost_report_id
              join public.properties lp on lp.id = lr.property_id
              join public.found_items fi on fi.id = mr.found_item_id
              join public.properties fp on fp.id = fi.property_id"""
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select mr.id, mr.lost_report_id, mr.found_item_id, mr.visual_similarity, mr.text_similarity,
                   mr.combined_similarity, mr.match_level, mr.review_status, mr.reviewed_at, mr.created_at,
                   lr.report_code, lr.item_name as lost_item_name, lr.category as lost_category, lr.description as lost_description,
                   lr.status as lost_status, lr.image_url as lost_image_path, lr.guest_id,
                   lp.property_name as lost_property_name, lp.city as lost_city, lp.country as lost_country,
                   fi.item_code, fi.item_name as found_item_name, fi.category as found_category, fi.description as found_description,
                   fi.color as found_color, fi.brand as found_brand, fi.found_date, fi.found_location, fi.storage_location,
                   fi.status as found_status, fi.image_url as found_image_path,
                   fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                   rev.full_name as reviewed_by_name, gp.full_name as guest_name
            {base}
            left join public.profiles rev on rev.id = mr.reviewed_by
            left join public.profiles gp on gp.id = lr.guest_id
            where {' and '.join(where)}
            order by mr.created_at desc, mr.combined_similarity desc
            limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    _serialize(items, g.token)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.patch("/<match_id>/review")
@require_roles("admin", "global_manager")
def review_match(match_id: str):
    match = _get_match(match_id)
    report = fetch_one("select * from public.lost_reports where id = %s", (match["lost_report_id"],))
    found = fetch_one("select * from public.found_items where id = %s", (match["found_item_id"],))
    user = g.user
    if user["role"] == "admin":
        allowed = str(report["property_id"]) == str(user.get("property_id")) or str(found["property_id"]) == str(user.get("property_id"))
        if not allowed:
            raise forbidden("Hasil matching ini di luar properti yang ditugaskan kepada Anda")
    data = request.get_json(silent=True) or {}
    decision = data.get("review_status")
    if decision not in ("approved", "rejected"):
        raise bad_request("review_status harus 'approved' atau 'rejected'")
    if str(match["review_status"]) != "pending":
        raise conflict("Hasil matching ini sudah ditinjau sebelumnya")
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """update public.match_results set review_status = %s, reviewed_by = %s, reviewed_at = now()
                   where id = %s returning *""",
                (decision, user["id"], match_id),
            )
            updated = row(cur.fetchone())
            if decision == "approved":
                cur.execute(
                    "update public.found_items set status = 'matched' where id = %s and status = 'stored'",
                    (match["found_item_id"],),
                )
                cur.execute(
                    """update public.lost_reports set status = 'match_found'
                       where id = %s and status in ('submitted', 'matching')""",
                    (match["lost_report_id"],),
                )
                add_notification(
                    cur,
                    report["guest_id"],
                    "Matching reviewed",
                    f"Kandidat untuk laporan {report['report_code']} telah disetujui petugas. Anda dapat mengajukan klaim dengan detail identifikasi tambahan.",
                    "matching_approved",
                    report["id"],
                )
            else:
                add_notification(
                    cur,
                    report["guest_id"],
                    "Matching reviewed",
                    f"Kandidat untuk laporan {report['report_code']} tidak sesuai setelah peninjauan petugas.",
                    "matching_rejected",
                    report["id"],
                )
            add_audit(cur, user["id"], "review_match_result", "match_results", match_id, {"decision": decision, "combined": float(match["combined_similarity"] or 0)})
    updated["found_image_url"] = storage.create_signed_url("found-item-images", found.get("image_url"), g.token)
    return {"item": updated}
