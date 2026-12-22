from __future__ import annotations

import psycopg
from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, conflict, not_found
from ..middleware.auth import invalidate_auth_cache, require_auth, require_roles
from ..services.audit import add_audit
from ..utils.validation import clean_str, require_fields

bp = Blueprint("properties", __name__, url_prefix="/properties")


@bp.get("")
@require_auth
def list_properties():
    return {"items": fetch_all("select * from public.properties order by property_name")}


@bp.post("")
@require_roles("global_manager")
def create_property():
    data = request.get_json(silent=True) or {}
    require_fields(data, ["property_name", "property_code", "country", "city"])
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """insert into public.properties (property_name, property_code, country, city, address, timezone)
                       values (%s, %s, %s, %s, %s, %s) returning *""",
                    (
                        clean_str(data, "property_name", 255, True),
                        clean_str(data, "property_code", 50, True).upper(),
                        clean_str(data, "country", 100, True),
                        clean_str(data, "city", 100, True),
                        clean_str(data, "address", 500),
                        clean_str(data, "timezone", 100),
                    ),
                )
                created = row(cur.fetchone())
                add_audit(cur, g.user["id"], "create_property", "properties", created["id"], {"property_code": created["property_code"]})
                return {"item": created}, 201
    except psycopg.errors.UniqueViolation:
        raise conflict("Kode properti sudah digunakan")


@bp.patch("/<property_id>")
@require_roles("global_manager")
def update_property(property_id: str):
    data = request.get_json(silent=True) or {}
    allowed = ["property_name", "property_code", "country", "city", "address", "timezone"]
    updates, params = [], []
    for field in allowed:
        if field in data:
            value = clean_str(data, field, 500 if field == "address" else 255, field in ("property_name", "property_code", "country", "city"))
            if field == "property_code" and value:
                value = value.upper()
            updates.append(f"{field} = %s")
            params.append(value)
    if not updates:
        raise bad_request("Tidak ada perubahan yang dikirim")
    params.append(property_id)
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(f"update public.properties set {', '.join(updates)} where id = %s returning *", params)
                updated = cur.fetchone()
                if not updated:
                    raise not_found("Properti tidak ditemukan")
                add_audit(cur, g.user["id"], "update_property", "properties", property_id, {"fields": list(data.keys())})
                invalidate_auth_cache()
                return {"item": row(updated)}
    except psycopg.errors.UniqueViolation:
        raise conflict("Kode properti sudah digunakan")
    except psycopg.errors.CheckViolation:
        raise bad_request("Data tidak valid")


@bp.delete("/<property_id>")
@require_roles("global_manager")
def delete_property(property_id: str):
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("delete from public.properties where id = %s returning id, property_name", (property_id,))
                deleted = cur.fetchone()
                if not deleted:
                    raise not_found("Properti tidak ditemukan")
                add_audit(cur, g.user["id"], "delete_property", "properties", property_id, {"property_name": deleted["property_name"]})
                return {"deleted": True, "id": property_id}
    except psycopg.errors.ForeignKeyViolation:
        raise conflict("Properti masih memiliki data terkait (pengguna, laporan, atau barang) dan tidak dapat dihapus")
