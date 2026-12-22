"""Analytics dari data aktual Supabase (tanpa angka statis)."""
from __future__ import annotations

from datetime import date, datetime

from flask import Blueprint, g, request

from ..db import fetch_all, fetch_one
from ..errors import bad_request, forbidden
from ..middleware.auth import require_auth
from ..utils.validation import is_uuid

bp = Blueprint("analytics", __name__, url_prefix="/analytics")


def _filters():
    user = g.user
    f = {"property_id": None, "country": None, "date_from": None, "date_to": None}
    if user["role"] == "admin":
        f["property_id"] = user.get("property_id")
        if not f["property_id"]:
            raise forbidden("Akun admin belum ditugaskan ke properti")
    else:
        pid = request.args.get("property_id")
        if pid and is_uuid(pid):
            f["property_id"] = pid
    country = request.args.get("country")
    if country:
        f["country"] = country
    for key in ("date_from", "date_to"):
        raw = request.args.get(key)
        if raw:
            try:
                datetime.strptime(raw[:10], "%Y-%m-%d")
            except ValueError:
                raise bad_request(f"{key} harus berformat YYYY-MM-DD")
            f[key] = raw[:10]
    if f["date_from"] and f["date_to"] and f["date_from"] > f["date_to"]:
        raise bad_request("date_from tidak boleh setelah date_to")
    return f


def _cond(alias: str, f: dict, date_col: str = "created_at") -> tuple[str, list]:
    sql, params = [], []
    if f["property_id"]:
        sql.append(f"{alias}.property_id = %s")
        params.append(f["property_id"])
    if f["date_from"]:
        sql.append(f"{alias}.{date_col} >= %s::date")
        params.append(f["date_from"])
    if f["date_to"]:
        sql.append(f"{alias}.{date_col} < (%s::date + interval '1 day')")
        params.append(f["date_to"])
    return (" and " + " and ".join(sql)) if sql else "", params


def _month_keys(n: int = 6) -> list[str]:
    today = date.today()
    y, m = today.year, today.month
    keys = []
    for _ in range(n):
        keys.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    return list(reversed(keys))


def _by_month(rows: list[dict], keys: list[str]) -> list[int]:
    mapping = {str(r["m"]): int(r["n"]) for r in rows}
    return [mapping.get(k, 0) for k in keys]


def _property_metrics(f: dict) -> list[dict]:
    params: list = []
    where = ["1=1"]
    if f["property_id"]:
        where.append("p.id = %s")
        params.append(f["property_id"])
    if f["country"]:
        where.append("p.country = %s")
        params.append(f["country"])
    l_sql, l_p = _cond("lr", f)
    fi_sql, fi_p = _cond("fi", f)
    mr_sql, mr_p = _cond("mr", f)
    c_sql, c_p = _cond("c", f)
    rr_sql, rr_p = _cond("rr", f, "updated_at")
    sql = f"""
    select p.id, p.property_name, p.country, p.city,
      (select count(*)::int from public.lost_reports lr where lr.property_id = p.id{l_sql}) as lost_reports,
      (select count(*)::int from public.found_items fi where fi.property_id = p.id{fi_sql}) as found_items,
      (select count(*)::int from public.match_results mr join public.lost_reports lr on lr.id = mr.lost_report_id
        where lr.property_id = p.id{mr_sql}) as ai_matches,
      (select coalesce(avg(mr.combined_similarity), 0)::float from public.match_results mr join public.lost_reports lr on lr.id = mr.lost_report_id
        where lr.property_id = p.id{mr_sql}) as avg_match_score,
      (select count(*)::int from public.claims c join public.found_items fi on fi.id = c.found_item_id
        where fi.property_id = p.id and c.status = 'pending'{c_sql}) as pending_claims,
      (select count(*)::int from public.claims c join public.found_items fi on fi.id = c.found_item_id
        where fi.property_id = p.id and c.status = 'approved'{c_sql}) as approved_claims,
      (select count(*)::int from public.claims c join public.found_items fi on fi.id = c.found_item_id
        where fi.property_id = p.id and c.status = 'rejected'{c_sql}) as rejected_claims,
      (select count(*)::int from public.found_items fi where fi.property_id = p.id and fi.status = 'returned'{fi_sql}) as returned_items,
      (select count(*)::int from public.return_records rr join public.claims c on c.id = rr.claim_id
         join public.found_items fi on fi.id = c.found_item_id
        where fi.property_id = p.id and rr.return_status not in ('closed','claim_rejected'){rr_sql}) as active_returns
    from public.properties p where {' and '.join(where)} order by p.property_name
    """
    all_params: list = []
    # Parameter diambil berurutan sesuai kemunculan placeholder di SQL:
    # l, fi, mr, mr, c, c, c, fi, rr, lalu where
    for block in (l_p, fi_p, mr_p, mr_p, c_p, c_p, c_p, fi_p, rr_p, params):
        all_params.extend(block)
    return fetch_all(sql, all_params)


@bp.get("/overview")
@require_auth
def overview():
    if g.user["role"] not in ("global_manager", "admin"):
        raise forbidden()
    f = _filters()
    pm = _property_metrics(f)

    def total(key: str) -> int:
        return sum(int(r[key] or 0) for r in pm)

    total_lost = total("lost_reports")
    approved = total("approved_claims")
    matches = total("ai_matches")
    weighted_score = sum(float(r["avg_match_score"] or 0) * int(r["ai_matches"] or 0) for r in pm)
    ai_sql, ai_p = _cond("mr", f)
    ai_join = "join public.lost_reports lr on lr.id = mr.lost_report_id" if ai_sql else ""
    ai_stats_row = fetch_one(
        f"""select count(*)::int as total,
                   coalesce(avg(mr.visual_similarity),0)::float as avg_visual,
                   coalesce(avg(mr.text_similarity),0)::float as avg_text,
                   coalesce(avg(mr.combined_similarity),0)::float as avg_combined,
                   count(*) filter (where mr.match_level = 'high')::int as high,
                   count(*) filter (where mr.match_level = 'medium')::int as medium,
                   count(*) filter (where mr.match_level = 'low')::int as low,
                   count(*) filter (where mr.review_status = 'pending')::int as review_pending,
                   count(*) filter (where mr.review_status = 'approved')::int as review_approved,
                   count(*) filter (where mr.review_status = 'rejected')::int as review_rejected
            from public.match_results mr
            {ai_join}
            where 1=1{ai_sql}""",
        ai_p,
    )
    ai_stats = ai_stats_row or {}

    # monthly (6 bulan terakhir)
    keys = _month_keys(6)
    def month_rows(table_sql: str, params: list, date_col: str = "created_at") -> list[dict]:
        return fetch_all(
            f"""select to_char(date_trunc('month', t.{date_col}), 'YYYY-MM') as m, count(*)::int as n
                from ({table_sql}) t
                where t.{date_col} >= date_trunc('month', now()) - interval '5 months'
                group by 1""",
            params,
        )

    cond_lr, p_lr = _cond("lr", f)
    cond_fi, p_fi = _cond("fi", f)
    cond_mr, p_mr = _cond("mr", f)
    cond_c, p_c = _cond("c", f, "reviewed_at")
    lost_series = _by_month(month_rows(f"select lr.created_at from public.lost_reports lr where 1=1{cond_lr}", p_lr), keys)
    found_series = _by_month(month_rows(f"select fi.created_at from public.found_items fi where 1=1{cond_fi}", p_fi), keys)
    match_series = _by_month(
        month_rows(f"select mr.created_at from public.match_results mr join public.lost_reports lr on lr.id = mr.lost_report_id where 1=1{cond_mr}", p_mr),
        keys,
    )
    approved_series = _by_month(
        month_rows(
            f"select c.reviewed_at from public.claims c join public.found_items fi on fi.id = c.found_item_id where c.status = 'approved' and c.reviewed_at is not null{cond_c}",
            p_c,
            "reviewed_at",
        ),
        keys,
    )

    # by country & top property
    countries: dict[str, dict] = {}
    for r in pm:
        c = countries.setdefault(
            r["country"],
            {"country": r["country"], "properties": 0, "lost_reports": 0, "found_items": 0, "ai_matches": 0, "pending_claims": 0, "approved_claims": 0, "returned_items": 0},
        )
        c["properties"] += 1
        for k in ("lost_reports", "found_items", "ai_matches", "pending_claims", "approved_claims", "returned_items"):
            c[k] += int(r[k] or 0)
    by_country = sorted(countries.values(), key=lambda x: -x["lost_reports"])

    # kategori laporan hilang
    cat_sql, cat_p = _cond("lr", f)
    categories = fetch_all(
        f"""select lr.category, count(*)::int as n from public.lost_reports lr
            where 1=1{cat_sql} group by lr.category order by n desc limit 8""",
        cat_p,
    )

    return {
        "filters": f,
        "summary": {
            "total_lost_reports": total_lost,
            "total_found_items": total("found_items"),
            "total_ai_matches": matches,
            "pending_claims": total("pending_claims"),
            "approved_claims": approved,
            "rejected_claims": total("rejected_claims"),
            "returned_items": total("returned_items"),
            "active_returns": total("active_returns"),
            "matching_success_rate": round((approved / total_lost) * 100, 1) if total_lost else 0.0,
            "avg_match_score": round(weighted_score / matches, 1) if matches else 0.0,
        },
        "ai": {
            "total": ai_stats.get("total", 0),
            "avg_visual": round(ai_stats.get("avg_visual", 0.0), 2),
            "avg_text": round(ai_stats.get("avg_text", 0.0), 2),
            "avg_combined": round(ai_stats.get("avg_combined", 0.0), 2),
            "high": ai_stats.get("high", 0),
            "medium": ai_stats.get("medium", 0),
            "low": ai_stats.get("low", 0),
            "review_pending": ai_stats.get("review_pending", 0),
            "review_approved": ai_stats.get("review_approved", 0),
            "review_rejected": ai_stats.get("review_rejected", 0),
        },
        "monthly": [
            {"month": k, "lost_reports": lost_series[i], "found_items": found_series[i], "ai_matches": match_series[i], "approved_claims": approved_series[i]}
            for i, k in enumerate(keys)
        ],
        "by_country": by_country,
        "by_property": sorted(pm, key=lambda x: (-int(x["lost_reports"] or 0), x["property_name"]))[:12],
        "categories": categories,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
    }
