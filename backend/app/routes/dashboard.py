from __future__ import annotations

from flask import Blueprint, g

from ..db import fetch_all, fetch_one
from ..middleware.auth import require_auth
from ..services import storage

bp = Blueprint("dashboard", __name__, url_prefix="/dashboard")


@bp.get("")
@require_auth
def dashboard():
    user = g.user
    role = user["role"]
    uid = user["id"]
    pid = user.get("property_id")
    unread = fetch_one("select count(*)::int as n from public.notifications where user_id = %s and is_read = false", (uid,))["n"]

    if role == "guest":
        stats = fetch_one(
            """select
                 (select count(*)::int from public.lost_reports where guest_id = %s) as my_reports,
                 (select count(*)::int from public.lost_reports where guest_id = %s and status in ('submitted','matching')) as open_reports,
                 (select count(*)::int from public.lost_reports where guest_id = %s and status in ('match_found','claim_pending')) as matched_reports,
                 (select count(*)::int from public.claims where guest_id = %s and status = 'pending') as pending_claims,
                 (select count(*)::int from public.claims where guest_id = %s and status = 'approved') as approved_claims,
                 (select count(*)::int from public.return_records rr join public.claims c on c.id = rr.claim_id
                   where c.guest_id = %s and rr.return_status not in ('closed','claim_rejected')) as active_returns
               """,
            (uid, uid, uid, uid, uid, uid),
        )
        recent = fetch_all(
            """select lr.id, lr.report_code, lr.item_name, lr.category, lr.status, lr.created_at, lr.image_url,
                      p.property_name, p.city, p.country
               from public.lost_reports lr join public.properties p on p.id = lr.property_id
               where lr.guest_id = %s order by lr.created_at desc limit 5""",
            (uid,),
        )
        for r in recent:
            r["image_signed_url"] = storage.create_signed_url("lost-item-images", r.get("image_url"), g.token) if r.get("image_url") else None
        notifs = fetch_all("select * from public.notifications where user_id = %s order by created_at desc limit 5", (uid,))
        return {"role": role, "unread": unread, "stats": stats, "recent_reports": recent, "recent_notifications": notifs}

    if role == "housekeeping":
        stats = fetch_one(
            """select
                 (select count(*)::int from public.found_items where property_id = %s) as found_items,
                 (select count(*)::int from public.found_items where property_id = %s and status = 'stored') as stored_items,
                 (select count(*)::int from public.found_items where property_id = %s and status = 'returned') as returned_items,
                 (select count(*)::int from public.found_items where property_id = %s and created_at >= date_trunc('month', now())) as this_month
               """,
            (pid, pid, pid, pid),
        )
        recent = fetch_all(
            "select id, item_code, item_name, category, status, image_url, storage_location, found_date, created_at from public.found_items where property_id = %s order by created_at desc limit 5",
            (pid,),
        )
        for r in recent:
            r["image_signed_url"] = storage.create_signed_url("found-item-images", r.get("image_url"), g.token) if r.get("image_url") else None
        return {"role": role, "unread": unread, "stats": stats, "recent_found_items": recent, "property": {"id": pid, "name": user.get("property_name")}}

    if role == "admin":
        stats = fetch_one(
            """select
                 (select count(*)::int from public.lost_reports where property_id = %s) as lost_reports,
                 (select count(*)::int from public.found_items where property_id = %s) as found_items,
                 (select count(*)::int from public.match_results mr join public.lost_reports lr on lr.id = mr.lost_report_id
                   where (lr.property_id = %s or exists (select 1 from public.found_items fi where fi.id = mr.found_item_id and fi.property_id = %s))
                     and mr.review_status = 'pending') as pending_matches,
                 (select count(*)::int from public.claims c join public.found_items fi on fi.id = c.found_item_id
                   where fi.property_id = %s and c.status = 'pending') as pending_claims,
                 (select count(*)::int from public.return_records rr join public.claims c on c.id = rr.claim_id
                   join public.found_items fi on fi.id = c.found_item_id
                   where fi.property_id = %s and rr.return_status not in ('closed','claim_rejected')) as active_returns,
                 (select count(*)::int from public.claims c join public.found_items fi on fi.id = c.found_item_id
                   where fi.property_id = %s and c.status = 'approved') as approved_claims
               """,
            (pid, pid, pid, pid, pid, pid, pid),
        )
        pending_matches = fetch_all(
            """select mr.id, mr.combined_similarity, mr.visual_similarity, mr.text_similarity, mr.match_level, mr.created_at,
                      lr.report_code, lr.item_name as lost_item_name, lr.property_id as lost_property_id,
                      fi.item_code, fi.item_name as found_item_name, fi.property_id as found_property_id,
                      fi.image_url as found_image_path
               from public.match_results mr
               join public.lost_reports lr on lr.id = mr.lost_report_id
               join public.found_items fi on fi.id = mr.found_item_id
               where (lr.property_id = %s or fi.property_id = %s) and mr.review_status = 'pending'
               order by mr.created_at desc, mr.combined_similarity desc limit 5""",
            (pid, pid),
        )
        for m in pending_matches:
            m["found_image_url"] = storage.create_signed_url("found-item-images", m.get("found_image_path"), g.token) if m.get("found_image_path") else None
        pending_claims = fetch_all(
            """select c.id, c.status, c.created_at, lr.report_code, lr.item_name as lost_item_name,
                      fi.item_code, fi.item_name as found_item_name, gp.full_name as guest_name
               from public.claims c
               join public.lost_reports lr on lr.id = c.lost_report_id
               join public.found_items fi on fi.id = c.found_item_id
               join public.profiles gp on gp.id = c.guest_id
               where fi.property_id = %s and c.status = 'pending' order by c.created_at desc limit 5""",
            (pid,),
        )
        return {"role": role, "unread": unread, "stats": stats, "pending_matches": pending_matches, "pending_claims": pending_claims, "property": {"id": pid, "name": user.get("property_name")}}

    # global_manager
    stats = fetch_one(
        """select
             (select count(*)::int from public.lost_reports) as lost_reports,
             (select count(*)::int from public.found_items) as found_items,
             (select count(*)::int from public.match_results) as ai_matches,
             (select count(*)::int from public.claims where status = 'pending') as pending_claims,
             (select count(*)::int from public.claims where status = 'approved') as approved_claims,
             (select count(*)::int from public.found_items where status = 'returned') as returned_items,
             (select count(*)::int from public.properties) as properties,
             (select count(*)::int from public.profiles where role in ('housekeeping','admin')) as staff
           """
    )
    recent_audit = fetch_all(
        """select a.id, a.action, a.table_name, a.details, a.created_at, p.full_name as actor_name, p.role as actor_role
           from public.audit_logs a left join public.profiles p on p.id = a.user_id
           order by a.created_at desc limit 8"""
    )
    country_stats = fetch_all(
        """select p.country, count(distinct p.id)::int as properties,
                  count(lr.id)::int as lost_reports
           from public.properties p left join public.lost_reports lr on lr.property_id = p.id
           group by p.country order by lost_reports desc limit 8"""
    )
    return {"role": role, "unread": unread, "stats": stats, "recent_audit": recent_audit, "country_stats": country_stats}
