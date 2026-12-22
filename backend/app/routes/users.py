from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, not_found
from ..middleware.auth import invalidate_auth_cache, require_auth, require_roles
from ..services.audit import add_audit
from ..utils.validation import clean_str, is_uuid, validate_phone

bp = Blueprint("users", __name__, url_prefix="/users")
ROLES = ("guest", "housekeeping", "admin", "global_manager")


@bp.get("")
@require_roles("global_manager")
def list_users():
    role = request.args.get("role")
    property_id = request.args.get("property_id")
    search = (request.args.get("search") or "").strip()
    where, params = ["1=1"], []
    if role:
        if role not in ROLES:
            raise bad_request("Role tidak valid")
        where.append("p.role = %s")
        params.append(role)
    if property_id and is_uuid(property_id):
        where.append("p.property_id = %s")
        params.append(property_id)
    if search:
        where.append("(p.full_name ilike %s or p.email ilike %s)")
        params.extend([f"%{search}%", f"%{search}%"])
    items = fetch_all(
        f"""select p.id, p.full_name, p.email, p.phone, p.role, p.property_id, p.created_at,
                   pr.property_name, pr.property_code, pr.country
            from public.profiles p left join public.properties pr on pr.id = p.property_id
            where {' and '.join(where)} order by p.created_at desc""",
        params,
    )
    return {"items": items}


@bp.patch("/<user_id>")
@require_roles("global_manager")
def update_user(user_id: str):
    data = request.get_json(silent=True) or {}
    target = fetch_one("select * from public.profiles where id = %s", (user_id,))
    if not target:
        raise not_found("Pengguna tidak ditemukan")
    new_role = data.get("role", str(target["role"]))
    if new_role not in ROLES:
        raise bad_request("Role tidak valid")
    new_property = data.get("property_id", target["property_id"])
    if new_property in ("", None):
        new_property = None
    if new_property and not is_uuid(new_property):
        raise bad_request("property_id tidak valid")
    if new_property and not fetch_one("select 1 as ok from public.properties where id = %s", (new_property,)):
        raise bad_request("Properti tidak ditemukan")
    if new_role in ("housekeeping", "admin") and not new_property:
        raise bad_request("Staf housekeeping/admin wajib memiliki properti")
    if new_role == "global_manager":
        new_property = new_property
    full_name = data.get("full_name", target["full_name"])
    phone = data.get("phone", target["phone"])
    if full_name is not None:
        full_name = str(full_name).strip()
        if not full_name or len(full_name) > 255:
            raise bad_request("Nama lengkap wajib diisi (maks 255 karakter)")
    if phone:
        phone = validate_phone(str(phone))
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """update public.profiles set role = %s, property_id = %s, full_name = %s, phone = %s
                   where id = %s returning id, full_name, email, phone, role, property_id""",
                (new_role, new_property, full_name, phone, user_id),
            )
            updated = row(cur.fetchone())
            add_audit(
                cur,
                g.user["id"],
                "update_user_assignment",
                "profiles",
                user_id,
                {"old_role": str(target["role"]), "new_role": new_role, "old_property_id": str(target["property_id"]) if target["property_id"] else None, "new_property_id": new_property},
            )
        invalidate_auth_cache()
    return {"item": updated}
