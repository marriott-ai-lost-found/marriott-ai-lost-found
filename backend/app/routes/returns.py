from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, conflict, forbidden, not_found
from ..middleware.auth import require_auth, require_roles
from ..services import storage
from ..services.audit import add_audit, add_notification
from ..utils.public_display import apply_guest_contact
from ..utils.validation import clean_str, is_uuid, parse_int

bp = Blueprint("returns", __name__, url_prefix="/returns")

RETURN_STATUSES = (
    "claim_approved", "claim_rejected", "preparing_for_return", "ready_for_collection",
    "shipped", "returned_to_guest", "closed",
)
# Alur pengembalian disederhanakan: admin boleh melewati tahap persiapan (langsung siap diambil /
# dikirim / diserahkan), dan "Returned to Guest" otomatis menutup kasus (tidak perlu klik Closed).
ALLOWED_TRANSITIONS = {
    "claim_approved": {"preparing_for_return", "ready_for_collection", "shipped", "returned_to_guest"},
    "preparing_for_return": {"ready_for_collection", "shipped", "returned_to_guest"},
    "ready_for_collection": {"returned_to_guest"},
    "shipped": {"returned_to_guest"},
    "returned_to_guest": set(),
    "closed": set(),
}

LABELS = {
    "claim_approved": "Claim Approved",
    "claim_rejected": "Claim Rejected",
    "preparing_for_return": "Preparing for Return",
    "ready_for_collection": "Ready for Collection",
    "shipped": "Shipped",
    "returned_to_guest": "Returned to Guest",
    "closed": "Closed",
}


def _get_return(return_id: str) -> dict:
    if not is_uuid(return_id):
        raise not_found("Data pengembalian tidak ditemukan")
    r = fetch_one("select * from public.return_records where id = %s", (return_id,))
    if not r:
        raise not_found("Data pengembalian tidak ditemukan")
    return r


def _detail(return_id: str, token: str) -> dict | None:
    d = fetch_one(
        """select rr.*, c.status as claim_status, c.guest_id, c.lost_report_id, c.found_item_id,
                  c.verification_details, c.review_notes, c.reviewed_at, c.certificate_code, c.certificate_issued_at,
                  lr.report_code, lr.item_name as lost_item_name, lr.status as lost_report_status,
                  lr.is_anonymous, lr.contact_information,
                  fi.item_code, fi.item_name as found_item_name, fi.image_url as found_image_path, fi.status as found_item_status,
                  fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                  fp.address as found_property_address,
                  gp.full_name as guest_name, gp.email as guest_email,
                  pb.full_name as processed_by_name
           from public.return_records rr
           join public.claims c on c.id = rr.claim_id
           join public.lost_reports lr on lr.id = c.lost_report_id
           join public.found_items fi on fi.id = c.found_item_id
           join public.properties fp on fp.id = fi.property_id
           join public.profiles gp on gp.id = c.guest_id
           left join public.profiles pb on pb.id = rr.processed_by
           where rr.id = %s""",
        (return_id,),
    )
    if d and d.get("found_image_path"):
        d["found_image_url"] = storage.create_signed_url("found-item-images", d["found_image_path"], token)
    return apply_guest_contact(d)


@bp.get("")
@require_auth
def list_returns():
    user = g.user
    role = user["role"]
    where, params = ["1=1"], []
    if role == "guest":
        where.append("c.guest_id = %s")
        params.append(user["id"])
    elif role == "admin":
        where.append("fi.property_id = %s")
        params.append(user["property_id"])
    elif role == "global_manager":
        pid = request.args.get("property_id")
        if pid and is_uuid(pid):
            where.append("fi.property_id = %s")
            params.append(pid)
    else:
        raise forbidden("Role Anda tidak memiliki akses ke data pengembalian")
    status = request.args.get("status")
    if status:
        if status not in RETURN_STATUSES:
            raise bad_request("Status pengembalian tidak valid")
        where.append("rr.return_status = %s")
        params.append(status)
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(lr.report_code ilike %s or fi.item_code ilike %s or fi.item_name ilike %s or coalesce(rr.tracking_number,'') ilike %s or coalesce(c.certificate_code,'') ilike %s)")
        params.extend([f"%{search}%"] * 5)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 10, 1, 100)
    base = """from public.return_records rr
              join public.claims c on c.id = rr.claim_id
              join public.lost_reports lr on lr.id = c.lost_report_id
              join public.found_items fi on fi.id = c.found_item_id
              join public.properties fp on fp.id = fi.property_id
              join public.profiles gp on gp.id = c.guest_id"""
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select rr.id, rr.claim_id, rr.return_method, rr.return_status, rr.tracking_number, rr.notes,
                   rr.processed_by, rr.returned_at, rr.created_at, rr.updated_at,
                   c.guest_id, c.lost_report_id, c.found_item_id, c.status as claim_status, c.certificate_code,
                   lr.report_code, lr.item_name as lost_item_name, lr.status as lost_report_status,
                   lr.is_anonymous, lr.contact_information,
                   fi.item_code, fi.item_name as found_item_name, fi.image_url as found_image_path,
                   fi.status as found_item_status, fi.storage_location,
                   fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                   fp.address as found_property_address,
                   gp.full_name as guest_name, gp.email as guest_email, pb.full_name as processed_by_name
            {base}
            left join public.profiles pb on pb.id = rr.processed_by
            where {' and '.join(where)}
            order by rr.updated_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("found-item-images", [it.get("found_image_path") for it in items], g.token)
    for it in items:
        it["found_image_url"] = urls.get(it.get("found_image_path")) if it.get("found_image_path") else None
        apply_guest_contact(it)
    return {"items": items, "total": total, "page": page, "per_page": per_page, "status_labels": LABELS}


@bp.get("/<return_id>")
@require_auth
def get_return(return_id: str):
    rec = _get_return(return_id)
    detail = _detail(return_id, g.token)
    user = g.user
    if user["role"] == "guest":
        if str(rec["guest_id"] if "guest_id" in rec else detail["guest_id"]) != user["id"]:
            raise forbidden()
    elif user["role"] == "admin":
        if str(detail["found_property_name"]) and not str(rec.get("claim_id")):
            raise forbidden()
        found = fetch_one("select property_id from public.found_items where id = %s", (detail["found_item_id"],))
        if str(found["property_id"]) != str(user.get("property_id")):
            raise forbidden()
    elif user["role"] != "global_manager":
        raise forbidden()
    logs = fetch_all(
        """select action, details, created_at from public.audit_logs
           where record_id = %s and table_name in ('return_records', 'claims') order by created_at desc limit 30""",
        (return_id,),
    )
    detail["history"] = logs
    return {"item": detail}


@bp.patch("/<return_id>")
@require_roles("admin", "global_manager")
def update_return(return_id: str):
    rec = _get_return(return_id)
    claim = fetch_one("select * from public.claims where id = %s", (rec["claim_id"],))
    found = fetch_one("select * from public.found_items where id = %s", (claim["found_item_id"],))
    report = fetch_one("select * from public.lost_reports where id = %s", (claim["lost_report_id"],))
    if g.user["role"] == "admin" and str(found["property_id"]) != str(g.user.get("property_id")):
        raise forbidden("Pengembalian ini bukan untuk barang pada properti yang ditugaskan kepada Anda")
    data = request.get_json(silent=True) or {}
    new_status = data.get("return_status")
    if new_status not in RETURN_STATUSES or new_status == "claim_rejected":
        raise bad_request("return_status tidak valid")
    current = str(rec["return_status"])
    if new_status not in ALLOWED_TRANSITIONS.get(current, set()):
        raise conflict(f"Transisi status tidak diizinkan: {LABELS.get(current, current)} → {LABELS.get(new_status, new_status)}")
    tracking = clean_str(data, "tracking_number", 255) or rec.get("tracking_number")
    notes = clean_str(data, "notes", 2000) if "notes" in data else rec.get("notes")
    if new_status == "shipped" and not tracking:
        raise bad_request("Nomor resi (tracking_number) wajib diisi untuk pengiriman", "validation_error", {"fields": ["tracking_number"]})
    with get_conn() as conn:
        with conn.cursor() as cur:
            sets = ["return_status = %s", "processed_by = %s", "tracking_number = %s", "notes = %s"]
            params = [new_status, g.user["id"], tracking, notes]
            if new_status == "returned_to_guest":
                sets.append("returned_at = now()")
            params.append(return_id)
            cur.execute(f"update public.return_records set {', '.join(sets)} where id = %s returning *", params)
            updated = row(cur.fetchone())
            if new_status == "returned_to_guest":
                cur.execute("update public.found_items set status = 'returned' where id = %s", (found["id"],))
                # Otomatis tutup kasus setelah barang diterima tamu (satu langkah lebih sedikit untuk admin).
                cur.execute("update public.lost_reports set status = 'closed' where id = %s", (report["id"],))
            if new_status == "closed":
                cur.execute("update public.lost_reports set status = 'closed' where id = %s", (report["id"],))
            # Notifikasi tamu
            if new_status == "ready_for_collection":
                title = "Item ready for collection"
                msg = f"Barang {found['item_name']} ({found['item_code']}) siap diambil di {found['storage_location'] or 'penerimaan properti'}."
                if claim.get("certificate_code"):
                    msg += f" Tunjukkan Surat Tanda Kehilangan {claim['certificate_code']} kepada resepsionis."
            elif new_status == "returned_to_guest":
                title = "Item returned"
                msg = f"Barang {found['item_name']} ({found['item_code']}) telah dikembalikan kepada Anda."
            elif new_status == "shipped":
                title = "Return status updated"
                msg = f"Barang {found['item_name']} sedang dikirim. Nomor resi: {tracking}."
            else:
                title = "Return status updated"
                msg = f"Status pengembalian {found['item_name']} diperbarui menjadi {LABELS[new_status]}."
            if not report.get("is_anonymous"):
                add_notification(cur, claim["guest_id"], title, msg, f"return_{new_status}", report["id"])
            add_audit(cur, g.user["id"], "update_return_status", "return_records", return_id, {"from": current, "to": new_status, "tracking_number": tracking})
    return {"item": _detail(return_id, g.token)}
