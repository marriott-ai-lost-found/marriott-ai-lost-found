from __future__ import annotations

import uuid

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, forbidden, not_found
from ..middleware.auth import require_auth, require_roles
from ..services import storage
from ..services.audit import add_audit
from ..services.matching import precompute_embeddings
from ..utils.validation import clean_str, is_uuid, parse_date, parse_int, require_fields, validate_image

bp = Blueprint("found_items", __name__, url_prefix="/found-items")

STATUSES = ("stored", "matched", "claim_pending", "approved", "returned", "unclaimed")
HK_ALLOWED_STATUS = ("stored", "unclaimed")


def _can_view(item: dict, user: dict) -> bool:
    role = user["role"]
    if role == "global_manager":
        return True
    if role in ("admin", "housekeeping"):
        return str(item["property_id"]) == str(user.get("property_id"))
    return False


def _get_item(item_id: str) -> dict:
    if not is_uuid(item_id):
        raise not_found("Barang temuan tidak ditemukan")
    item = fetch_one("select * from public.found_items where id = %s", (item_id,))
    if not item:
        raise not_found("Barang temuan tidak ditemukan")
    return item


@bp.post("")
@require_roles("housekeeping", "admin")
def create_found_item():
    data = dict(request.form)
    require_fields(data, ["item_name", "category", "description", "found_date"])
    property_id = g.user.get("property_id")
    if not property_id:
        raise forbidden("Akun Anda belum ditugaskan ke properti mana pun")
    if data.get("property_id") and str(data["property_id"]) != str(property_id):
        raise forbidden("Anda hanya dapat mencatat barang temuan pada properti yang ditugaskan")
    image_file = request.files.get("image")
    img_bytes, mime, ext = validate_image(image_file)
    item_id = str(uuid.uuid4())
    item_code = f"TMP-{uuid.uuid4().hex[:8]}"
    image_path = f"{property_id}/{g.user['id']}/{item_id}.{ext}"
    storage.upload_object("found-item-images", image_path, img_bytes, mime, g.token)
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """insert into public.found_items
                        (id, item_code, recorded_by, property_id, item_name, category, description, color, brand,
                         found_date, found_location, storage_location, image_url, status)
                       values (%s, '', %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'stored')
                       returning *""",
                    (
                        item_id,
                        g.user["id"],
                        property_id,
                        clean_str(data, "item_name", 255, True),
                        clean_str(data, "category", 100, True),
                        clean_str(data, "description", 2000, True),
                        clean_str(data, "color", 100),
                        clean_str(data, "brand", 100),
                        parse_date(data, "found_date", True, not_future=True),
                        clean_str(data, "found_location", 255),
                        clean_str(data, "storage_location", 255),
                        image_path,
                    ),
                )
                created = dict(cur.fetchone())
                add_audit(cur, g.user["id"], "create_found_item", "found_items", created["id"], {"item_code": created["item_code"]})
    except Exception:
        storage.delete_object("found-item-images", image_path, g.token)
        raise
    created = row(created)
    # Cache embedding (teks + foto) segera setelah barang dicatat — best-effort.
    precompute_embeddings("found", item_id, created, img_bytes, mime)
    created["image_signed_url"] = storage.create_signed_url("found-item-images", image_path, g.token)
    return {"item": created}, 201


@bp.get("")
@require_roles("housekeeping", "admin", "global_manager")
def list_found_items():
    user = g.user
    where, params = ["1=1"], []
    if user["role"] in ("housekeeping", "admin"):
        where.append("fi.property_id = %s")
        params.append(user["property_id"])
    else:
        pid = request.args.get("property_id")
        if pid and is_uuid(pid):
            where.append("fi.property_id = %s")
            params.append(pid)
    status = request.args.get("status")
    if status:
        if status not in STATUSES:
            raise bad_request("Status tidak valid")
        where.append("fi.status = %s")
        params.append(status)
    category = request.args.get("category")
    if category:
        where.append("fi.category = %s")
        params.append(category)
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(fi.item_name ilike %s or fi.item_code ilike %s or fi.description ilike %s or fi.brand ilike %s)")
        params.extend([f"%{search}%"] * 4)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 10, 1, 100)
    base = """from public.found_items fi
              join public.properties p on p.id = fi.property_id
              join public.profiles rp on rp.id = fi.recorded_by"""
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select fi.*, p.property_name, p.city as property_city, p.country as property_country,
                   rp.full_name as recorded_by_name,
                   (select count(*)::int from public.match_results mr where mr.found_item_id = fi.id) as match_count
            {base} where {' and '.join(where)}
            order by fi.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("found-item-images", [it.get("image_url") for it in items], g.token)
    for it in items:
        it["image_signed_url"] = urls.get(it.get("image_url")) if it.get("image_url") else None
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.get("/<item_id>")
@require_roles("housekeeping", "admin", "global_manager")
def get_found_item(item_id: str):
    item = _get_item(item_id)
    if not _can_view(item, g.user):
        raise forbidden()
    detail = fetch_one(
        """select fi.*, p.property_name, p.city as property_city, p.country as property_country,
                  rp.full_name as recorded_by_name
           from public.found_items fi join public.properties p on p.id = fi.property_id
           join public.profiles rp on rp.id = fi.recorded_by where fi.id = %s""",
        (item_id,),
    )
    detail["image_signed_url"] = storage.create_signed_url("found-item-images", detail.get("image_url"), g.token) if detail.get("image_url") else None
    return {"item": detail}


@bp.patch("/<item_id>")
@require_roles("housekeeping", "admin", "global_manager")
def update_found_item(item_id: str):
    item = _get_item(item_id)
    if not _can_view(item, g.user):
        raise forbidden("Barang temuan ini bukan milik properti Anda")
    data = request.get_json(silent=True) or {}
    updates, params = [], []
    if "storage_location" in data:
        updates.append("storage_location = %s")
        params.append(clean_str(data, "storage_location", 255))
    if "status" in data:
        status = data["status"]
        if status not in STATUSES:
            raise bad_request("Status tidak valid")
        if g.user["role"] == "housekeeping" and status not in HK_ALLOWED_STATUS:
            raise forbidden("Housekeeping hanya dapat mengubah status penyimpanan (stored/unclaimed)")
        if g.user["role"] == "housekeeping" and str(item["status"]) not in ("stored", "unclaimed"):
            raise forbidden("Status barang yang sudah diproses admin tidak dapat diubah housekeeping")
        updates.append("status = %s")
        params.append(status)
    if not updates:
        raise bad_request("Tidak ada perubahan yang dikirim")
    params.append(item_id)
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(f"update public.found_items set {', '.join(updates)} where id = %s returning *", params)
            updated = row(cur.fetchone())
            add_audit(cur, g.user["id"], "update_found_item", "found_items", item_id, {"fields": {k: data[k] for k in data if k in ("status", "storage_location")}})
    updated["image_signed_url"] = storage.create_signed_url("found-item-images", updated.get("image_url"), g.token) if updated.get("image_url") else None
    return {"item": updated}
