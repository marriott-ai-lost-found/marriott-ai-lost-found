"""Endpoint publik tanpa login untuk tamu: lapor barang hilang, lacak, klaim, dan katalog.

Keamanan: laporan tamu tanpa akun disimpan atas nama profil tamu internal (walk-in) dan
diakses lewat token pelacakan acak (tracking_token) yang hanya diberikan saat laporan dibuat.
Endpoint ini tidak pernah membuka data laporan milik tamu lain.
"""
from __future__ import annotations

import json
import logging
import uuid

from flask import Blueprint, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import ApiError, bad_request, conflict, not_found
from ..services import storage
from ..services.audit import add_audit, notify_property_admins
from ..services.matching import precompute_embeddings, run_matching
from ..services.public_guest import get_session
from ..utils.validation import (
    clean_str,
    is_uuid,
    parse_date,
    parse_int,
    require_fields,
    validate_email,
    validate_image,
    validate_phone,
)

logger = logging.getLogger(__name__)
bp = Blueprint("public", __name__, url_prefix="/public")

CATALOG_COLUMNS = """fi.id, fi.item_code, fi.item_name, fi.category, fi.description, fi.color, fi.brand,
                    fi.found_date, fi.property_id, fi.image_url, fi.status, fi.created_at,
                    p.property_name, p.city as property_city, p.country as property_country"""


def _walkin() -> dict:
    return get_session()


def _attempt_upload(bucket: str, object_path: str, data: bytes, mime: str) -> None:
    """Upload dengan token walk-in; bila token kedaluwarsa, segarkan sekali lalu coba lagi."""
    last_exc: ApiError | None = None
    for force in (False, True):
        try:
            storage.upload_object(bucket, object_path, data, mime, get_session(force=force)["token"])
            return
        except ApiError as exc:
            last_exc = exc
    assert last_exc is not None
    raise last_exc


def _anonymous_report(token: str) -> dict:
    if not is_uuid(token):
        raise not_found("Tautan pelacakan tidak ditemukan")
    rep = fetch_one(
        """select lr.*, p.property_name, p.city as property_city, p.country as property_country
           from public.lost_reports lr
           join public.properties p on p.id = lr.property_id
           where lr.tracking_token = %s and lr.is_anonymous = true""",
        (token,),
    )
    if not rep:
        raise not_found("Tautan pelacakan tidak ditemukan atau sudah tidak berlaku")
    return rep


# ------------------------------------------------------------------ properties
@bp.get("/properties")
def public_properties():
    items = fetch_all(
        "select id, property_code, property_name, city, country from public.properties order by property_name"
    )
    return {"items": items}


# ------------------------------------------------------------------ catalog
@bp.get("/found-catalog")
def public_catalog():
    token = _walkin()["token"]
    where, params = ["fi.status in ('stored','matched')"], []
    search = (request.args.get("search") or "").strip()
    if search:
        where.append(
            "(fi.item_name ilike %s or fi.category ilike %s or fi.description ilike %s or fi.color ilike %s "
            "or fi.brand ilike %s or p.property_name ilike %s or p.city ilike %s)"
        )
        params.extend([f"%{search}%"] * 7)
    category = request.args.get("category")
    if category:
        where.append("fi.category = %s")
        params.append(category)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 9, 1, 30)
    base = "from public.found_items fi join public.properties p on p.id = fi.property_id"
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select {CATALOG_COLUMNS} {base} where {' and '.join(where)}
            order by fi.found_date desc, fi.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("found-item-images", [it.get("image_url") for it in items], token)
    for it in items:
        it["image_signed_url"] = urls.get(it.get("image_url")) if it.get("image_url") else None
        it.pop("image_url", None)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.get("/found-catalog/<item_id>")
def public_catalog_item(item_id: str):
    if not is_uuid(item_id):
        raise not_found("Barang temuan tidak ditemukan")
    token = _walkin()["token"]
    item = fetch_one(
        f"""select {CATALOG_COLUMNS} from public.found_items fi join public.properties p on p.id = fi.property_id
            where fi.id = %s and fi.status in ('stored','matched')""",
        (item_id,),
    )
    if not item:
        raise bad_request("Barang temuan tidak tersedia untuk diklaim atau tidak ditemukan")
    item["image_signed_url"] = storage.create_signed_url("found-item-images", item.get("image_url"), token) if item.get("image_url") else None
    item.pop("image_url", None)
    return {"item": item}


# ------------------------------------------------------------------ create report
@bp.post("/lost-reports")
def create_public_report():
    form = request.form
    data = dict(form)
    require_fields(data, ["item_name", "category", "description", "lost_date", "property_id"])

    property_id = data.get("property_id")
    if not is_uuid(property_id) or not fetch_one("select 1 as ok from public.properties where id = %s", (property_id,)):
        raise bad_request("Properti tidak valid", "validation_error", {"fields": ["property_id"]})

    contact_raw = form.get("contact_information")
    contact: dict = {}
    if contact_raw:
        try:
            parsed = json.loads(contact_raw)
            if not isinstance(parsed, dict):
                raise ValueError
            contact = parsed
        except ValueError:
            raise bad_request("contact_information harus berupa objek JSON", "validation_error")
    for key in ("email", "phone", "preferred_contact"):
        if form.get(key):
            contact[key] = form.get(key)
    contact["email"] = str(contact.get("email") or "").strip() or None
    contact["phone"] = str(contact.get("phone") or "").strip() or None
    if contact.get("email"):
        validate_email(contact["email"])
    if contact.get("phone"):
        validate_phone(contact["phone"])
    if not contact.get("email") and not contact.get("phone"):
        raise bad_request(
            "Email atau nomor telepon wajib diisi agar petugas dapat menghubungi Anda",
            "validation_error",
            {"fields": ["email", "phone"]},
        )
    contact = {k: v for k, v in contact.items() if v}

    guest = _walkin()
    guest_id, token = guest["user_id"], guest["token"]

    report_id = str(uuid.uuid4())
    image_path = None
    img_bytes, mime = None, None
    image_file = request.files.get("image")
    if image_file and image_file.filename:
        img_bytes, mime, ext = validate_image(image_file)
        image_path = f"{guest_id}/{property_id}/{report_id}.{ext}"
        _attempt_upload("lost-item-images", image_path, img_bytes, mime)

    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """insert into public.lost_reports
                        (id, report_code, guest_id, property_id, item_name, category, description, color, brand,
                         lost_date, lost_location, image_url, contact_information, is_anonymous)
                       values (%s, '', %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, true)
                       returning *""",
                    (
                        report_id,
                        guest_id,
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
                add_audit(cur, None, "create_lost_report_public", "lost_reports", created["id"], {"report_code": created["report_code"]})
    except Exception:
        if image_path:
            storage.delete_object("lost-item-images", image_path, get_session()["token"])
        raise

    created = row(created)
    # Cache embedding (teks + foto) best-effort, lalu jalankan AI matching otomatis satu kali.
    precompute_embeddings("lost", report_id, created, img_bytes, mime)
    matched = 0
    try:
        res = run_matching(report_id, {"id": guest_id, "role": "guest"}, get_session()["token"])
        matched = len(res.get("results") or [])
    except ApiError as exc:
        logger.warning("AI matching publik gagal untuk %s: %s", report_id, exc)
    except Exception as exc:  # noqa: BLE001
        logger.exception("AI matching publik error untuk %s: %s", report_id, exc)

    return {"tracking_token": created["tracking_token"], "report_code": created["report_code"], "matches_found": matched}, 201


# ------------------------------------------------------------------ tracking
@bp.post("/track/lookup")
def lookup_track():
    """Cari tautan pelacakan dari kode laporan + email/nomor telepon yang dipakai saat melapor."""
    data = request.get_json(silent=True) or {}
    code = str(data.get("report_code") or "").strip().upper()
    contact = str(data.get("contact") or "").strip().lower()
    if not code or not contact:
        raise bad_request("Kode laporan dan email atau nomor telepon wajib diisi", "validation_error", {"fields": ["report_code", "contact"]})
    rep = fetch_one(
        "select tracking_token, contact_information from public.lost_reports where upper(report_code) = %s and is_anonymous = true",
        (code,),
    )
    if not rep:
        raise not_found("Laporan tidak ditemukan. Periksa kembali kode laporan dan kontak yang Anda pakai saat melapor.")
    ci = rep.get("contact_information") or {}
    if isinstance(ci, str):
        try:
            ci = json.loads(ci)
        except ValueError:
            ci = {}
    email_ok = bool(ci.get("email")) and contact == str(ci.get("email")).strip().lower()
    digits = lambda v: "".join(ch for ch in str(v or "") if ch.isdigit())  # noqa: E731
    c_digits, p_digits = digits(contact), digits(ci.get("phone"))
    phone_ok = bool(p_digits) and len(c_digits) >= 6 and (c_digits == p_digits or c_digits.endswith(p_digits) or p_digits.endswith(c_digits))
    if not (email_ok or phone_ok):
        raise not_found("Laporan tidak ditemukan. Periksa kembali kode laporan dan kontak yang Anda pakai saat melapor.")
    return {"tracking_token": str(rep["tracking_token"])}


@bp.get("/track/<token>")
def track_report(token: str):
    rep = _anonymous_report(token)
    token_w = _walkin()["token"]
    report_id = rep["id"]

    image_url = storage.create_signed_url("lost-item-images", rep.get("image_url"), token_w) if rep.get("image_url") else None
    report_view = {
        "report_code": rep["report_code"],
        "item_name": rep["item_name"],
        "category": rep["category"],
        "description": rep["description"],
        "color": rep.get("color"),
        "brand": rep.get("brand"),
        "lost_date": rep["lost_date"],
        "lost_location": rep.get("lost_location"),
        "status": str(rep["status"]),
        "created_at": rep.get("created_at"),
        "updated_at": rep.get("updated_at"),
        "property_name": rep.get("property_name"),
        "property_city": rep.get("property_city"),
        "property_country": rep.get("property_country"),
        "contact_information": rep.get("contact_information") or {},
        "image_signed_url": image_url,
    }

    matches = fetch_all(
        """select mr.id, mr.lost_report_id, mr.found_item_id, mr.visual_similarity, mr.text_similarity,
                  mr.combined_similarity, mr.match_level, mr.review_status, mr.reviewed_at, mr.created_at,
                  fi.item_code, fi.item_name, fi.category, fi.description as found_description, fi.color, fi.brand,
                  fi.found_date, fi.found_location, fi.status as found_status, fi.image_url as found_image_path,
                  fp.property_name as found_property_name, fp.city as found_city, fp.country as found_country,
                  rev.full_name as reviewed_by_name,
                  (select c.id from public.claims c where c.lost_report_id = mr.lost_report_id
                        and c.found_item_id = mr.found_item_id and c.status in ('pending','approved')
                        order by c.created_at desc limit 1) as active_claim_id
           from public.match_results mr
           join public.found_items fi on fi.id = mr.found_item_id
           join public.properties fp on fp.id = fi.property_id
           left join public.profiles rev on rev.id = mr.reviewed_by
           where mr.lost_report_id = %s
           order by mr.combined_similarity desc nulls last""",
        (report_id,),
    )
    urls = storage.create_signed_urls("found-item-images", [m.get("found_image_path") for m in matches], token_w)
    for m in matches:
        m["found_image_url"] = urls.get(m.get("found_image_path")) if m.get("found_image_path") else None

    claims = fetch_all(
        """select c.id, c.status, c.verification_details, c.review_notes, c.reviewed_at, c.created_at,
                  c.certificate_code, c.certificate_issued_at,
                  fi.item_code, fi.item_name as found_item_name,
                  rr.return_status, rr.return_method, rr.tracking_number, rr.notes as return_notes,
                  rr.returned_at, rr.updated_at as return_updated_at
           from public.claims c
           join public.found_items fi on fi.id = c.found_item_id
           left join public.return_records rr on rr.claim_id = c.id
           where c.lost_report_id = %s
           order by c.created_at desc""",
        (report_id,),
    )
    email_by_claim: dict[str, dict] = {}
    claim_ids = [str(cl["id"]) for cl in claims]
    if claim_ids:
        outbox = fetch_all(
            """select distinct on (claim_id) claim_id, status, to_email, sent_at
               from public.email_outbox
               where template = 'claim_certificate' and claim_id = any(%s::uuid[])
               order by claim_id, created_at desc""",
            (claim_ids,),
        )
        email_by_claim = {str(r["claim_id"]): r for r in outbox}
    for cl in claims:
        cl["status"] = str(cl["status"])
        if cl.get("return_status") is not None:
            cl["return_status"] = str(cl["return_status"])
        if cl.get("return_method") is not None:
            cl["return_method"] = str(cl["return_method"])
        mail = email_by_claim.get(str(cl["id"]))
        cl["certificate_email_status"] = str(mail["status"]) if mail else None
        cl["certificate_email_to"] = (mail.get("to_email") if mail else None) or None
        cl["certificate_emailed_at"] = mail.get("sent_at") if mail else None

    return {"report": report_view, "matches": matches, "claims": claims}


# ------------------------------------------------------------------ public claim
@bp.post("/track/<token>/claims")
def create_public_claim(token: str):
    rep = _anonymous_report(token)
    data = request.get_json(silent=True) or {}
    found_item_id = data.get("found_item_id")
    details = clean_str(data, "verification_details", 2000)
    if not is_uuid(found_item_id):
        raise bad_request("found_item_id wajib diisi", "validation_error", {"fields": ["found_item_id"]})
    if not details or len(details) < 10:
        raise bad_request(
            "Detail identifikasi tambahan wajib diisi (minimal 10 karakter)",
            "validation_error",
            {"fields": ["verification_details"]},
        )
    if str(rep["status"]) not in ("match_found", "submitted"):
        raise conflict("Laporan ini tidak dapat diklaim pada status saat ini")
    found = fetch_one("select * from public.found_items where id = %s", (found_item_id,))
    if not found:
        raise not_found("Barang temuan tidak ditemukan")
    match = fetch_one(
        "select * from public.match_results where lost_report_id = %s and found_item_id = %s",
        (rep["id"], found_item_id),
    )
    if not match:
        raise bad_request("Barang temuan ini bukan kandidat hasil AI matching untuk laporan Anda")
    if str(match["review_status"]) == "rejected":
        raise conflict("Kandidat ini sudah ditolak petugas dan tidak dapat diklaim")
    if str(found["status"]) in ("returned", "unclaimed"):
        raise conflict("Barang temuan ini sudah tidak tersedia untuk diklaim")
    existing = fetch_one(
        "select id from public.claims where lost_report_id = %s and status in ('pending','approved') limit 1",
        (rep["id"],),
    )
    if existing:
        raise conflict("Laporan ini sudah memiliki klaim yang sedang diproses atau disetujui")

    guest_id = _walkin()["user_id"]
    with get_conn() as conn:
        with conn.cursor() as cur:
            try:
                cur.execute(
                    """insert into public.claims (lost_report_id, found_item_id, guest_id, verification_details)
                       values (%s, %s, %s, %s) returning *""",
                    (rep["id"], found_item_id, guest_id, details),
                )
            except Exception as exc:
                if "duplicate" in str(exc).lower():
                    raise conflict("Klaim duplikat terdeteksi")
                raise
            claim = dict(cur.fetchone())
            cur.execute("update public.lost_reports set status = 'claim_pending' where id = %s", (rep["id"],))
            cur.execute(
                "update public.found_items set status = 'claim_pending' where id = %s and status in ('stored','matched')",
                (found_item_id,),
            )
            notify_property_admins(
                cur,
                found["property_id"],
                "New claim needs verification",
                f"Klaim baru untuk barang {found['item_code']} ({found['item_name']}) menunggu verifikasi.",
                "claim_needs_verification",
                rep["id"],
            )
            add_audit(cur, None, "create_claim_public", "claims", claim["id"], {"lost_report_id": str(rep["id"]), "found_item_id": found_item_id})
    return {"item": {"id": str(claim["id"]), "status": str(claim["status"])}}, 201
