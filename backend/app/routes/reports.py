from __future__ import annotations

import json
import uuid

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, forbidden, not_found
from ..middleware.auth import require_auth, require_roles
from ..services import storage
from ..services.audit import add_audit, add_notification
from ..services.matching import precompute_embeddings, run_matching
from ..utils.public_display import apply_guest_contact
from ..utils.validation import (
    clean_str,
    is_uuid,
    parse_date,
    parse_int,
    validate_email,
    validate_image,
    validate_phone,
)

bp = Blueprint("reports", __name__, url_prefix="/lost-reports")

REPORT_STATUSES = ("submitted", "matching", "match_found", "claim_pending", "resolved", "closed")


def _can_view(report: dict, user: dict) -> bool:
    role = user["role"]
    if role == "guest":
        return str(report["guest_id"]) == user["id"]
    if role == "global_manager":
        return True
    if role in ("admin", "housekeeping"):
        return str(report["property_id"]) == str(user.get("property_id"))
    return False


def _get_report(report_id: str) -> dict:
    if not is_uuid(report_id):
        raise not_found("Laporan kehilangan tidak ditemukan")
    rep = fetch_one("select * from public.lost_reports where id = %s", (report_id,))
    if not rep:
        raise not_found("Laporan kehilangan tidak ditemukan")
    return rep


def _serialize_matches(matches: list[dict], token: str) -> list[dict]:
    urls = storage.create_signed_urls("found-item-images", [m.get("found_image_path") for m in matches], token)
    for m in matches:
        m["found_image_url"] = urls.get(m.get("found_image_path")) if m.get("found_image_path") else None
    return matches


@bp.post("")
@require_roles("guest")
def create_report():
    form = request.form
    data = dict(form)
    from ..utils.validation import require_fields  # lokal: menghindari import melingkar saat modul dimuat

    require_fields(data, ["item_name", "category", "description", "lost_date", "property_id"])
    property_id = data.get("property_id")
    if not is_uuid(property_id) or not fetch_one("select 1 as ok from public.properties where id = %s", (property_id,)):
        raise bad_request("Properti tidak valid", "validation_error", {"fields": ["property_id"]})
    contact_raw = form.get("contact_information")
    contact: dict = {}
    if contact_raw:
        try:
            contact = json.loads(contact_raw)
            if not isinstance(contact, dict):
                raise ValueError
        except ValueError:
            raise bad_request("contact_information harus berupa objek JSON", "validation_error")
    for key in ("email", "phone", "preferred_contact"):
        if form.get(key):
            contact[key] = form.get(key)
    if contact.get("email"):
        validate_email(contact["email"])
    if contact.get("phone"):
        validate_phone(contact["phone"])
    if not contact.get("email") and not contact.get("phone"):
        contact["email"] = g.user.get("email")

    image_path = None
    img_bytes, mime = None, None
    image_file = request.files.get("image")
    report_id = str(uuid.uuid4())
    if image_file and image_file.filename:
        img_bytes, mime, ext = validate_image(image_file)
        image_path = f"{g.user['id']}/{property_id}/{report_id}.{ext}"
        storage.upload_object("lost-item-images", image_path, img_bytes, mime, g.token)

    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """insert into public.lost_reports
                        (id, report_code, guest_id, property_id, item_name, category, description, color, brand,
                         lost_date, lost_location, image_url, contact_information)
                       values (%s, '', %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb)
                       returning *""",
                    (
                        report_id,
                        g.user["id"],
                        property_id,
                        clean_str(data, "item_name", 255, True),
                        clean_str(data, "category", 100, True),
                        clean_str(data, "description", 2000, True),
                        clean_str(data, "color", 100),
                        clean_str(data, "brand", 100),
                        parse_date(data, "lost_date", True, not_future=True),
                        clean_str(data, "lost_location", 255),
                        image_path,
                        json.dumps(contact),
                    ),
                )
                created = dict(cur.fetchone())
                add_notification(
                    cur,
                    g.user["id"],
                    "Lost report submitted",
                    f"Laporan kehilangan {created['report_code']} berhasil dikirim dan akan diproses oleh tim Lost & Found.",
                    "lost_report_submitted",
                    created["id"],
                )
                add_audit(cur, g.user["id"], "create_lost_report", "lost_reports", created["id"], {"report_code": created["report_code"]})
    except Exception:
        if image_path:
            storage.delete_object("lost-item-images", image_path, g.token)
        raise
    created = row(created)
    # Cache embedding (teks + foto) segera setelah laporan dibuat — best-effort.
    precompute_embeddings("lost", report_id, created, img_bytes, mime)
    created["image_signed_url"] = storage.create_signed_url("lost-item-images", image_path, g.token) if image_path else None
    return {"item": created}, 201


@bp.get("")
@require_auth
def list_reports():
    user = g.user
    role = user["role"]
    where, params = ["1=1"], []
    if role == "guest":
        where.append("lr.guest_id = %s")
        params.append(user["id"])
    elif role in ("admin", "housekeeping"):
        where.append("lr.property_id = %s")
        params.append(user["property_id"])
    elif role == "global_manager":
        pid = request.args.get("property_id")
        if pid and is_uuid(pid):
            where.append("lr.property_id = %s")
            params.append(pid)
    status = request.args.get("status")
    if status:
        if status not in REPORT_STATUSES:
            raise bad_request("Status tidak valid")
        where.append("lr.status = %s")
        params.append(status)
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(lr.item_name ilike %s or lr.report_code ilike %s or lr.category ilike %s or lr.description ilike %s)")
        params.extend([f"%{search}%"] * 4)
    category = request.args.get("category")
    if category:
        where.append("lr.category = %s")
        params.append(category)
    date_from = request.args.get("date_from")
    if date_from:
        where.append("lr.created_at >= %s::date")
        params.append(date_from)
    date_to = request.args.get("date_to")
    if date_to:
        where.append("lr.created_at < (%s::date + interval '1 day')")
        params.append(date_to)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 10, 1, 100)
    base = """from public.lost_reports lr
              join public.properties p on p.id = lr.property_id
              join public.profiles gp on gp.id = lr.guest_id"""
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select lr.*, p.property_name, p.city as property_city, p.country as property_country,
                   gp.full_name as guest_name, gp.email as guest_email,
                   (select count(*)::int from public.match_results mr where mr.lost_report_id = lr.id) as match_count,
                   (select max(mr.combined_similarity) from public.match_results mr where mr.lost_report_id = lr.id) as top_score
            {base} where {' and '.join(where)}
            order by lr.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("lost-item-images", [it.get("image_url") for it in items], g.token)
    for it in items:
        it["image_signed_url"] = urls.get(it.get("image_url")) if it.get("image_url") else None
        apply_guest_contact(it)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.get("/<report_id>")
@require_auth
def get_report(report_id: str):
    rep = _get_report(report_id)
    if not _can_view(rep, g.user):
        raise forbidden()
    detail = fetch_one(
        """select lr.*, p.property_name, p.city as property_city, p.country as property_country,
                  gp.full_name as guest_name, gp.email as guest_email
           from public.lost_reports lr
           join public.properties p on p.id = lr.property_id
           join public.profiles gp on gp.id = lr.guest_id where lr.id = %s""",
        (report_id,),
    )
    detail["image_signed_url"] = storage.create_signed_url("lost-item-images", detail.get("image_url"), g.token) if detail.get("image_url") else None
    apply_guest_contact(detail)
    return {"item": detail}


@bp.patch("/<report_id>")
@require_roles("admin", "global_manager")
def update_report(report_id: str):
    rep = _get_report(report_id)
    if g.user["role"] == "admin" and str(rep["property_id"]) != str(g.user.get("property_id")):
        raise forbidden("Laporan ini bukan milik properti yang ditugaskan kepada Anda")
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("submitted", "match_found", "resolved", "closed"):
        raise bad_request("Status tidak dapat diubah ke nilai tersebut")
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("update public.lost_reports set status = %s where id = %s returning *", (status, report_id))
            updated = row(cur.fetchone())
            add_audit(cur, g.user["id"], "update_lost_report_status", "lost_reports", report_id, {"from": str(rep["status"]), "to": status})
    return {"item": updated}


@bp.get("/<report_id>/matches")
@require_auth
def report_matches(report_id: str):
    rep = _get_report(report_id)
    if not _can_view(rep, g.user):
        raise forbidden()
    items = fetch_all(
        """select mr.id, mr.lost_report_id, mr.found_item_id, mr.visual_similarity, mr.text_similarity,
                  mr.combined_similarity, mr.match_level, mr.review_status, mr.reviewed_by, mr.reviewed_at, mr.created_at,
                  fi.item_code, fi.item_name, fi.category, fi.description as found_description, fi.color, fi.brand,
                  fi.found_date, fi.found_location, fi.status as found_status, fi.image_url as found_image_path,
                  fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                  rev.full_name as reviewed_by_name,
                  (select c.id from public.claims c where c.lost_report_id = mr.lost_report_id
                        and c.found_item_id = mr.found_item_id and c.guest_id = %s
                        and c.status in ('pending','approved') order by c.created_at desc limit 1) as active_claim_id
           from public.match_results mr
           join public.found_items fi on fi.id = mr.found_item_id
           join public.properties fp on fp.id = fi.property_id
           left join public.profiles rev on rev.id = mr.reviewed_by
           where mr.lost_report_id = %s
           order by mr.combined_similarity desc nulls last""",
        (g.user["id"], report_id),
    )
    _serialize_matches(items, g.token)
    return {"items": items, "report": {"id": rep["id"], "report_code": rep["report_code"], "status": str(rep["status"]), "item_name": rep["item_name"]}}


@bp.post("/<report_id>/matches/run")
@require_auth
def run_report_matching(report_id: str):
    rep = _get_report(report_id)
    user = g.user
    allowed = user["role"] == "global_manager" or (
        user["role"] == "guest" and str(rep["guest_id"]) == user["id"]
    ) or (user["role"] == "admin" and str(rep["property_id"]) == str(user.get("property_id")))
    if not allowed:
        raise forbidden("Anda tidak berwenang menjalankan AI matching untuk laporan ini")
    data = request.get_json(silent=True) or {}
    weights = None
    if "weights" in data:
        if user["role"] not in ("global_manager", "admin"):
            raise forbidden("Hanya admin/global manager yang dapat mengubah bobot")
        weights = data["weights"]
    result = run_matching(report_id, user, g.token, weights=weights)
    return result


@bp.get("/<report_id>/timeline")
@require_auth
def report_timeline(report_id: str):
    """Riwayat perubahan status laporan dari audit log (tanpa data sensitif)."""
    rep = _get_report(report_id)
    if not _can_view(rep, g.user):
        raise forbidden()
    logs = fetch_all(
        """select a.action, a.details, a.created_at, p.full_name as actor_name, p.role as actor_role
           from public.audit_logs a left join public.profiles p on p.id = a.user_id
           where a.record_id = %s or (a.table_name = 'match_results' and a.details->>'lost_report_id' = %s)
           order by a.created_at desc limit 50""",
        (report_id, report_id),
    )
    return {"items": logs}
