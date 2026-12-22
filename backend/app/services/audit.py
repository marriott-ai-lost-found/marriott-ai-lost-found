"""Notifikasi in-app & audit log (ditulis backend pada koneksi terpercaya)."""
from __future__ import annotations

import json
from typing import Any


def add_notification(cur, user_id: str, title: str, message: str, ntype: str, related_report_id: str | None = None) -> None:
    cur.execute(
        """insert into public.notifications (user_id, title, message, notification_type, related_report_id)
           values (%s, %s, %s, %s, %s)""",
        (user_id, title[:255], message, ntype[:100], related_report_id),
    )


def add_audit(
    cur,
    user_id: str | None,
    action: str,
    table_name: str,
    record_id: str | None = None,
    details: dict[str, Any] | None = None,
) -> None:
    cur.execute(
        """insert into public.audit_logs (user_id, action, table_name, record_id, details)
           values (%s, %s, %s, %s, %s::jsonb)""",
        (user_id, action[:100], table_name[:100], record_id, json.dumps(details or {}, default=str)),
    )


def notify_property_admins(cur, property_id: str, title: str, message: str, ntype: str, related_report_id: str | None = None) -> None:
    cur.execute(
        """insert into public.notifications (user_id, title, message, notification_type, related_report_id)
           select id, %s, %s, %s, %s from public.profiles where property_id = %s and role = 'admin'""",
        (title[:255], message, ntype[:100], related_report_id, property_id),
    )
