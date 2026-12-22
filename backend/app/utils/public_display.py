"""Tampilan kontak tamu untuk laporan/klaim tanpa akun (anonim)."""
from __future__ import annotations

from typing import Any


def apply_guest_contact(item: dict[str, Any] | None) -> dict[str, Any] | None:
    """Untuk laporan anonim, tampilkan kontak yang diisi tamu, bukan akun walk-in internal.

    Baris dari SQL perlu menyertakan `is_anonymous` dan `contact_information`.
    """
    if not item or not item.get("is_anonymous"):
        return item
    contact = item.get("contact_information")
    if isinstance(contact, str):
        try:
            import json

            contact = json.loads(contact)
        except ValueError:
            contact = {}
    contact = contact if isinstance(contact, dict) else {}
    parts = [str(contact.get("email")).strip() if contact.get("email") else "", str(contact.get("phone")).strip() if contact.get("phone") else ""]
    item["guest_name"] = "Tamu tanpa akun"
    item["guest_email"] = " · ".join(p for p in parts if p) or "-"
    item.setdefault("guest_phone", contact.get("phone"))
    return item
