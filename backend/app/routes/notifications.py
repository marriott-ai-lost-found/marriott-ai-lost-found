from __future__ import annotations

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one, get_conn, row
from ..errors import bad_request, not_found
from ..middleware.auth import require_auth
from ..utils.validation import is_uuid, parse_int

bp = Blueprint("notifications", __name__, url_prefix="/notifications")


@bp.get("")
@require_auth
def list_notifications():
    where, params = ["user_id = %s"], [g.user["id"]]
    if request.args.get("unread") in ("1", "true"):
        where.append("is_read = false")
    page = parse_int(request.args, "page", 1, 1, 100000)
    per_page = parse_int(request.args, "per_page", 15, 1, 50)
    total = fetch_one(f"select count(*)::int as n from public.notifications where {' and '.join(where)}", params)["n"]
    items = fetch_all(
        f"""select n.*, lr.report_code from public.notifications n
            left join public.lost_reports lr on lr.id = n.related_report_id
            where {' and '.join(where)} order by n.created_at desc limit %s offset %s""",
        params + [per_page, (page - 1) * per_page],
    )
    unread = fetch_one("select count(*)::int as n from public.notifications where user_id = %s and is_read = false", (g.user["id"],))["n"]
    return {"items": items, "total": total, "unread": unread, "page": page, "per_page": per_page}


@bp.patch("/<notification_id>/read")
@require_auth
def mark_read(notification_id: str):
    if not is_uuid(notification_id):
        raise not_found("Notifikasi tidak ditemukan")
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "update public.notifications set is_read = true where id = %s and user_id = %s returning *",
                (notification_id, g.user["id"]),
            )
            updated = cur.fetchone()
            if not updated:
                raise not_found("Notifikasi tidak ditemukan")
            return {"item": row(updated)}


@bp.post("/read-all")
@require_auth
def mark_all_read():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("update public.notifications set is_read = true where user_id = %s and is_read = false", (g.user["id"],))
            return {"updated": cur.rowcount}
