from __future__ import annotations

from flask import Blueprint, g

from ..config import Config
from ..db import fetch_one
from ..middleware.auth import require_auth
from ..services import ai_client

bp = Blueprint("auth", __name__)


@bp.get("/health")
def health():
    db_ok = True
    try:
        fetch_one("select 1 as ok")
    except Exception:
        db_ok = False
    ai = ai_client.health()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": db_ok,
        "ai_service": ai or {"status": "unavailable"},
    }


@bp.get("/me")
@require_auth
def me():
    unread = fetch_one(
        "select count(*)::int as n from public.notifications where user_id = %s and is_read = false",
        (g.user["id"],),
    )
    return {
        "user": g.user,
        "unread_notifications": unread["n"] if unread else 0,
        "ai": {
            "visual_weight": Config.AI_VISUAL_WEIGHT,
            "text_weight": Config.AI_TEXT_WEIGHT,
            "high_threshold": Config.AI_HIGH_THRESHOLD,
            "medium_threshold": Config.AI_MEDIUM_THRESHOLD,
            "service_url": Config.AI_SERVICE_URL,
        },
    }
