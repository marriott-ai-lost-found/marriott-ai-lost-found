from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one
from ..middleware.auth import require_roles
from ..utils.validation import is_uuid, parse_int

bp = Blueprint("audit", __name__, url_prefix="/audit-logs")


@bp.get("")
@require_roles("global_manager")
def list_audit_logs():
    where, params = ["1=1"], []
    table = request.args.get("table_name")
    if table:
        where.append("a.table_name = %s")
        params.append(table)
    action = request.args.get("action")
    if action:
        where.append("a.action ilike %s")
        params.append(f"%{action}%")
    search = (request.args.get("search") or "").strip()
    if search:
        where.append("(a.action ilike %s or coalesce(p.full_name,'') ilike %s or coalesce(a.details::text,'') ilike %s)")
        params.extend([f"%{search}%"] * 3)
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 20, 1, 100)
    base = "from public.audit_logs a left join public.profiles p on p.id = a.user_id"
    total = fetch_one(f"select count(*)::int as n {base} where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select a.*, p.full_name as actor_name, p.role as actor_role {base}
            where {' and '.join(where)} order by a.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    return {"items": items, "total": total, "page": page, "per_page": per_page}
