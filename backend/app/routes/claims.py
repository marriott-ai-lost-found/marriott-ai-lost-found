from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, conflict, forbidden, not_found
from ..middleware.auth import require_auth, require_roles
from ..services import storage
from ..services.audit import add_audit, add_notification, notify_property_admins
from ..services.certificates import generate_unique_certificate_code, send_claim_certificate
from ..utils.public_display import apply_guest_contact
from ..utils.validation import clean_str, is_uuid, parse_int

bp = Blueprint("claims", __name__, url_prefix="/claims")

CLAIM_STATUSES = ("pending", "approved", "rejected")


def _get_claim(claim_id: str) -> dict:
    if not is_uuid(claim_id):
        raise not_found("Klaim tidak ditemukan")
    c = fetch_one("select * from public.claims where id = %s", (claim_id,))
    if not c:
        raise not_found("Klaim tidak ditemukan")
    return c


def _claim_detail(claim_id: str, token: str) -> dict | None:
    detail = fetch_one(
        """select c.*, lr.report_code, lr.item_name as lost_item_name, lr.description as lost_description,
                  lr.property_id as lost_property_id, lr.guest_id as report_guest_id,
                  lr.is_anonymous, lr.contact_information,
                  fi.item_code, fi.item_name as found_item_name, fi.description as found_description, fi.color, fi.brand,
                  fi.image_url as found_image_path, fi.property_id as found_property_id, fi.status as found_item_status,
                  fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                  lp.property_name as lost_property_name,
                  gp.full_name as guest_name, gp.email as guest_email,
                  rev.full_name as reviewed_by_name
           from public.claims c
           join public.lost_reports lr on lr.id = c.lost_report_id
           join public.properties lp on lp.id = lr.property_id
           join public.found_items fi on fi.id = c.found_item_id
           join public.properties fp on fp.id = fi.property_id
           join public.profiles gp on gp.id = c.guest_id
           left join public.profiles rev on rev.id = c.reviewed_by
           where c.id = %s""",
        (claim_id,),
    )
    if detail and detail.get("found_image_path"):
        detail["found_image_url"] = storage.create_signed_url("found-item-images", detail["found_image_path"], token)
    return apply_guest_contact(detail)


def _can_admin_claim(claim: dict, found_property_id: str, user: dict) -> bool:
    if user["role"] == "global_manager":
        return True
    return user["role"] == "admin" and str(found_property_id) == str(user.get("property_id"))


@bp.post("")
@require_roles("guest")
def create_claim():
    data = request.get_json(silent=True) or {}
    lost_report_id = data.get("lost_report_id")
    found_item_id = data.get("found_item_id")
    details = clean_str(data, "verification_details", 2000)
    if not is_uuid(lost_report_id) or not is_uuid(found_item_id):
        raise bad_request("lost_report_id dan found_item_id wajib diisi")
    if not details or len(details) < 10:
        raise bad_request("Detail identifikasi tambahan wajib diisi (minimal 10 karakter)", "validation_error", {"fields": ["verification_details"]})
    report = fetch_one("select * from public.lost_reports where id = %s", (lost_report_id,))
    if not report:
        raise not_found("Laporan kehilangan tidak ditemukan")
    if str(report["guest_id"]) != g.user["id"]:
        raise forbidden("Anda hanya dapat mengklaim barang untuk laporan milik sendiri")
    if str(report["status"]) not in ("match_found", "submitted"):
        raise conflict("Laporan ini tidak dapat diklaim pada status saat ini")
    found = fetch_one("select * from public.found_items where id = %s", (found_item_id,))
    if not found:
        raise not_found("Barang temuan tidak ditemukan")
    match = fetch_one(
        "select * from public.match_results where lost_report_id = %s and found_item_id = %s",
        (lost_report_id, found_item_id),
    )
    if not match:
        raise bad_request("Barang temuan ini bukan kandidat hasil AI matching untuk laporan Anda")
    # Alur disederhanakan: tamu boleh langsung mengajukan klaim pada kandidat AI yang belum ditolak.
    # Verifikasi kepemilikan tetap dilakukan Admin saat meninjau klaim (step manusia tetap ada).
    if str(match["review_status"]) == "rejected":
        raise conflict("Kandidat ini sudah ditolak petugas dan tidak dapat diklaim")
    if str(found["status"]) in ("returned", "unclaimed"):
        raise conflict("Barang temuan ini sudah tidak tersedia untuk diklaim")
    existing = fetch_one(
        "select id, status from public.claims where lost_report_id = %s and status in ('pending','approved') limit 1",
        (lost_report_id,),
    )
    if existing:
        raise conflict("Laporan ini sudah memiliki klaim yang sedang diproses atau disetujui")
    with get_conn() as conn:
        with conn.cursor() as cur:
            try:
                cur.execute(
                    """insert into public.claims (lost_report_id, found_item_id, guest_id, verification_details)
                       values (%s, %s, %s, %s) returning *""",
                    (lost_report_id, found_item_id, g.user["id"], details),
                )
            except Exception as exc:
                if "duplicate" in str(exc).lower():
                    raise conflict("Klaim duplikat terdeteksi")
                raise
            claim = dict(cur.fetchone())
            cur.execute("update public.lost_reports set status = 'claim_pending' where id = %s", (lost_report_id,))
            cur.execute(
                "update public.found_items set status = 'claim_pending' where id = %s and status in ('stored','matched')",
                (found_item_id,),
            )
            add_notification(
                cur,
                g.user["id"],
                "Claim submitted",
                f"Klaim Anda untuk laporan {report['report_code']} telah diajukan dan menunggu verifikasi petugas.",
                "claim_submitted",
                lost_report_id,
            )
            notify_property_admins(
                cur,
                found["property_id"],
                "New claim needs verification",
                f"Klaim baru untuk barang {found['item_code']} ({found['item_name']}) menunggu verifikasi.",
                "claim_needs_verification",
                lost_report_id,
            )
            add_audit(cur, g.user["id"], "create_claim", "claims", claim["id"], {"lost_report_id": lost_report_id, "found_item_id": found_item_id})
    return {"item": _claim_detail(claim["id"], g.token)}, 201


@bp.get("")
@require_auth
def list_claims():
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
        raise forbidden("Role Anda tidak memiliki akses ke daftar klaim")
    status = request.args.get("status")
    if status:
        if status not in CLAIM_STATUSES:
            raise bad_request("Status tidak valid")
        where.append("c.status = %s")
        params.append(status)
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(lr.report_code ilike %s or fi.item_code ilike %s or fi.item_name ilike %s or lr.item_name ilike %s or coalesce(c.certificate_code,'') ilike %s)")
        params.extend([f"%{search}%"] * 5)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 10, 1, 100)
    base = """from public.claims c
              join public.lost_reports lr on lr.id = c.lost_report_id
              join public.found_items fi on fi.id = c.found_item_id
              join public.properties fp on fp.id = fi.property_id
              join public.properties lp on lp.id = lr.property_id
              join public.profiles gp on gp.id = c.guest_id"""
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select c.id, c.lost_report_id, c.found_item_id, c.guest_id, c.verification_details, c.status,
                   c.reviewed_by, c.review_notes, c.reviewed_at, c.created_at, c.updated_at,
                   c.certificate_code, c.certificate_issued_at,
                   lr.report_code, lr.item_name as lost_item_name, lr.description as lost_description,
                   lr.is_anonymous, lr.contact_information,
                   fi.item_code, fi.item_name as found_item_name, fi.description as found_description,
                   fi.image_url as found_image_path, fi.status as found_item_status,
                   fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                   lp.property_name as lost_property_name, lp.city as lost_city, lp.country as lost_country,
                   gp.full_name as guest_name, gp.email as guest_email, rev.full_name as reviewed_by_name,
                   rr.id as return_id, rr.return_status, rr.return_method
            {base}
            left join public.profiles rev on rev.id = c.reviewed_by
            left join public.return_records rr on rr.claim_id = c.id
            where {' and '.join(where)}
            order by c.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("found-item-images", [it.get("found_image_path") for it in items], g.token)
    for it in items:
        it["found_image_url"] = urls.get(it.get("found_image_path")) if it.get("found_image_path") else None
        apply_guest_contact(it)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.get("/<claim_id>")
@require_auth
def get_claim(claim_id: str):
    claim = _get_claim(claim_id)
    user = g.user
    detail = _claim_detail(claim_id, g.token)
    if user["role"] == "guest":
        if str(claim["guest_id"]) != user["id"]:
            raise forbidden()
    elif user["role"] == "admin":
        if str(detail["found_property_id"]) != str(user.get("property_id")):
            raise forbidden()
    elif user["role"] != "global_manager":
        raise forbidden()
    detail["return_record"] = row(fetch_one("select * from public.return_records where claim_id = %s order by created_at desc limit 1", (claim_id,)))
    return {"item": detail}


@bp.patch("/<claim_id>/review")
@require_roles("admin", "global_manager")
def review_claim(claim_id: str):
    claim = _get_claim(claim_id)
    report = fetch_one("select * from public.lost_reports where id = %s", (claim["lost_report_id"],))
    found = fetch_one("select * from public.found_items where id = %s", (claim["found_item_id"],))
    if not _can_admin_claim(claim, str(found["property_id"]), g.user):
        raise forbidden("Klaim ini bukan untuk barang pada properti yang ditugaskan kepada Anda")
    data = request.get_json(silent=True) or {}
    decision = data.get("decision")
    if decision not in ("approved", "rejected"):
        raise bad_request("decision harus 'approved' atau 'rejected'")
    if str(claim["status"]) != "pending":
        raise conflict("Klaim ini sudah diputuskan sebelumnya")
    review_notes = clean_str(data, "review_notes", 2000)
    if decision == "rejected" and not review_notes:
        raise bad_request("Alasan penolakan (review_notes) wajib diisi", "validation_error", {"fields": ["review_notes"]})
    return_method = data.get("return_method") or "pickup"
    if return_method not in ("pickup", "shipping"):
        raise bad_request("return_method harus 'pickup' atau 'shipping'")
    # Tahapan dipersingkat: saat menyetujui klaim, admin bisa langsung menetapkan status pengembalian
    # (mis. langsung "Ready for Collection" atau "Shipped") sehingga tidak perlu satu langkah tambahan.
    initial_status = data.get("initial_return_status") or "claim_approved"
    if initial_status not in ("claim_approved", "preparing_for_return", "ready_for_collection", "shipped"):
        raise bad_request("initial_return_status tidak valid")
    tracking_number = clean_str(data, "tracking_number", 255)
    if initial_status == "shipped":
        if not tracking_number:
            raise bad_request("Nomor resi (tracking_number) wajib diisi untuk status Shipped", "validation_error", {"fields": ["tracking_number"]})
        return_method = "shipping"
    elif initial_status == "ready_for_collection" and data.get("return_method") is None:
        return_method = "pickup"
    # Surat Tanda Kehilangan: kode verifikasi unik dibuat saat klaim disetujui.
    cert_code = generate_unique_certificate_code() if decision == "approved" else None
    with get_conn() as conn:
        with conn.cursor() as cur:
            if decision == "approved":
                cur.execute(
                    """update public.claims set status = %s, reviewed_by = %s, review_notes = %s, reviewed_at = now(),
                              certificate_code = coalesce(certificate_code, %s),
                              certificate_issued_at = coalesce(certificate_issued_at, now())
                       where id = %s returning *""",
                    (decision, g.user["id"], review_notes, cert_code, claim_id),
                )
            else:
                cur.execute(
                    """update public.claims set status = %s, reviewed_by = %s, review_notes = %s, reviewed_at = now()
                       where id = %s returning *""",
                    (decision, g.user["id"], review_notes, claim_id),
                )
            updated = row(cur.fetchone())
            if decision == "approved":
                cert_code = (updated or {}).get("certificate_code") or cert_code
                cur.execute("update public.lost_reports set status = 'resolved' where id = %s", (claim["lost_report_id"],))
                cur.execute("update public.found_items set status = 'approved' where id = %s", (claim["found_item_id"],))
                cur.execute("select id from public.return_records where claim_id = %s", (claim_id,))
                if not cur.fetchone():
                    cur.execute(
                        """insert into public.return_records (claim_id, return_method, return_status, tracking_number, processed_by)
                           values (%s, %s, %s, %s, %s) returning id""",
                        (claim_id, return_method, initial_status, tracking_number, g.user["id"]),
                    )
                # Tamu tanpa akun memantau status lewat halaman /track/:token (tidak punya inbox).
                if not report.get("is_anonymous"):
                    add_notification(
                        cur,
                        claim["guest_id"],
                        "Claim approved",
                        f"Klaim Anda untuk {found['item_name']} ({found['item_code']}) disetujui. Surat Tanda Kehilangan {cert_code} telah diterbitkan — tunjukkan surat/kode ini ke resepsionis saat mengambil barang.",
                        "claim_approved",
                        claim["lost_report_id"],
                    )
                    if initial_status == "ready_for_collection":
                        add_notification(
                            cur,
                            claim["guest_id"],
                            "Item ready for collection",
                            f"Barang {found['item_name']} ({found['item_code']}) siap diambil di {found.get('storage_location') or 'penerimaan properti'}. Tunjukkan Surat Tanda Kehilangan {cert_code} kepada resepsionis.",
                            "return_ready_for_collection",
                            claim["lost_report_id"],
                        )
                    elif initial_status == "shipped":
                        add_notification(
                            cur,
                            claim["guest_id"],
                            "Return status updated",
                            f"Barang {found['item_name']} sedang dikirim. Nomor resi: {tracking_number}.",
                            "return_shipped",
                            claim["lost_report_id"],
                        )
                    elif initial_status == "preparing_for_return":
                        add_notification(
                            cur,
                            claim["guest_id"],
                            "Item being prepared for return",
                            f"Barang {found['item_name']} sedang disiapkan untuk pengembalian ({return_method}).",
                            "return_preparing_for_return",
                            claim["lost_report_id"],
                        )
            else:
                cur.execute("update public.lost_reports set status = 'match_found' where id = %s", (claim["lost_report_id"],))
                cur.execute(
                    """update public.found_items set status = 'stored'
                       where id = %s and status = 'claim_pending'""",
                    (claim["found_item_id"],),
                )
                if not report.get("is_anonymous"):
                    add_notification(
                        cur,
                        claim["guest_id"],
                        "Claim rejected",
                        f"Klaim Anda untuk {found['item_name']} ({found['item_code']}) ditolak. Catatan petugas: {review_notes}",
                        "claim_rejected",
                        claim["lost_report_id"],
                    )
            add_audit(cur, g.user["id"], "review_claim", "claims", claim_id, {"decision": decision, "return_method": return_method if decision == "approved" else None, "initial_return_status": initial_status if decision == "approved" else None, "certificate_code": cert_code if decision == "approved" else None})
    # Kirim Surat Tanda Kehilangan ke email tamu setelah transaksi tersimpan (kegagalan email tidak membatalkan approval).
    certificate_email = send_claim_certificate(claim_id) if decision == "approved" else None
    return {"item": _claim_detail(claim_id, g.token), "certificate_email": certificate_email}


@bp.post("/<claim_id>/certificate/email")
@require_roles("admin", "global_manager")
def email_claim_certificate(claim_id: str):
    """Kirim ulang Surat Tanda Kehilangan (kode + surat) ke email tamu."""
    claim = _get_claim(claim_id)
    found = fetch_one("select property_id from public.found_items where id = %s", (claim["found_item_id"],))
    if not _can_admin_claim(claim, str(found["property_id"]), g.user):
        raise forbidden("Klaim ini bukan untuk barang pada properti yang ditugaskan kepada Anda")
    if str(claim["status"]) != "approved" or not claim.get("certificate_code"):
        raise conflict("Surat Tanda Kehilangan hanya tersedia untuk klaim yang sudah disetujui")
    certificate_email = send_claim_certificate(claim_id)
    return {"certificate_email": certificate_email, "item": _claim_detail(claim_id, g.token)}
