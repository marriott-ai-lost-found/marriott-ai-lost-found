"""Katalog barang temuan yang dapat dicari Guest (fitur "Cari Barang Temuan").

Hanya mengembalikan data aman (tanpa data pribadi, perekam, atau lokasi penyimpanan internal).
Barang yang sudah returned/unclaimed tidak ditampilkan.
"""
from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one
from ..errors import bad_request, not_found
from ..middleware.auth import require_auth
from ..services import storage
from ..utils.validation import is_uuid, parse_int

bp = Blueprint("found_catalog", __name__, url_prefix="/found-catalog")

PUBLIC_COLUMNS = """fi.id, fi.item_code, fi.item_name, fi.category, fi.description, fi.color, fi.brand,
                    fi.found_date, fi.property_id, fi.image_url, fi.status, fi.created_at,
                    p.property_name, p.city as property_city, p.country as property_country"""


@bp.get("")
@require_auth
def list_catalog():
    where, params = ["fi.status in ('stored','matched')"], []
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(fi.item_name ilike %s or fi.category ilike %s or fi.description ilike %s or fi.color ilike %s or fi.brand ilike %s or p.property_name ilike %s or p.city ilike %s)")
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
        f"""select {PUBLIC_COLUMNS} {base} where {' and '.join(where)}
            order by fi.found_date desc, fi.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    urls = storage.create_signed_urls("found-item-images", [it.get("image_url") for it in items], g.token)
    for it in items:
        it["image_signed_url"] = urls.get(it.get("image_url")) if it.get("image_url") else None
        it.pop("image_url", None)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@bp.get("/<item_id>")
@require_auth
def get_catalog_item(item_id: str):
    if not is_uuid(item_id):
        raise not_found("Barang temuan tidak ditemukan")
    item = fetch_one(
        f"""select {PUBLIC_COLUMNS} from public.found_items fi join public.properties p on p.id = fi.property_id
            where fi.id = %s and fi.status in ('stored','matched')""",
        (item_id,),
    )
    if not item:
        raise bad_request("Barang temuan tidak tersedia untuk diklaim atau tidak ditemukan")
    item["image_signed_url"] = storage.create_signed_url("found-item-images", item.get("image_url"), g.token) if item.get("image_url") else None
    item.pop("image_url", None)
    return {"item": item}
