"""Unit test Surat Tanda Kehilangan (tanpa database / jaringan). Jalankan: pytest tests/backend -q"""
from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.config import Config  # noqa: E402
from app.services import certificates as cert  # noqa: E402


def _claim(**overrides) -> dict:
    base = {
        "id": "11111111-1111-1111-1111-111111111111",
        "status": "approved",
        "certificate_code": "STK-2026-ABC234",
        "certificate_issued_at": datetime(2026, 12, 22, 13, 35, tzinfo=timezone.utc),
        "reviewed_at": datetime(2026, 12, 22, 13, 35, tzinfo=timezone.utc),
        "report_code": "LST-2026-0099",
        "tracking_token": "22222222-2222-2222-2222-222222222222",
        "is_anonymous": True,
        "contact_information": {"email": "tamu@example.test", "phone": "+62 812 7777 8888"},
        "item_code": "FND-2026-0015",
        "found_item_name": "Brown leather wallet",
        "property_name": "Bali Nusa Dua Resort & Spa",
        "property_city": "Bali",
        "property_country": "Indonesia",
        "guest_name": "Tamu tanpa akun",
        "guest_email": "walkin.guest@marriott-demo.test",
        "return_status": "ready_for_collection",
        "return_method": "pickup",
    }
    base.update(overrides)
    return base


class _FakeCursor:
    def __init__(self, sink: list):
        self.sink = sink

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.sink.append((sql, params))


class _FakeConn:
    def __init__(self, sink: list):
        self.sink = sink

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def cursor(self):
        return _FakeCursor(self.sink)


def test_generate_certificate_code_format_and_alphabet():
    code = cert.generate_certificate_code(2026)
    assert code.startswith("STK-2026-")
    assert len(code) == len("STK-2026-") + 6
    suffix = code.split("-")[-1]
    assert all(ch in cert._CODE_ALPHABET for ch in suffix)
    # Tanpa karakter ambigu 0/O/1/I
    assert not set(suffix) & set("0O1I")
    assert len({cert.generate_certificate_code() for _ in range(50)}) == 50


def test_recipient_and_owner_display():
    assert cert.recipient_email(_claim()) == "tamu@example.test"
    assert cert.recipient_email(_claim(contact_information={"phone": "+62"})) is None
    assert cert.recipient_email(_claim(contact_information="not-json")) is None
    registered = _claim(is_anonymous=False, guest_name="Ayu Wijaya", guest_email="guest.ayu@marriott-demo.test")
    assert cert.recipient_email(registered) == "guest.ayu@marriott-demo.test"
    assert cert.owner_display_name(_claim()) == "Pemilik barang terverifikasi"
    assert cert.owner_display_name(registered) == "Ayu Wijaya"


def test_email_content_has_code_instructions_and_tracking_link(monkeypatch):
    monkeypatch.setattr(Config, "APP_PUBLIC_URL", "https://example.test")
    subject, text, html = cert.build_claim_certificate_email(_claim())
    assert "STK-2026-ABC234" in subject and "Brown leather wallet" in subject
    for body in (text, html):
        assert "STK-2026-ABC234" in body
        assert "LST-2026-0099" in body
        assert "FND-2026-0015" in body
        assert "Bali Nusa Dua Resort &amp; Spa" in body or "Bali Nusa Dua Resort & Spa" in body
        assert "resepsionis" in body.lower()
        assert "https://example.test/track/22222222-2222-2222-2222-222222222222" in body
    assert "Cara mengambil barang" in html
    assert "<script" not in html.lower()


def test_email_escapes_user_controlled_fields(monkeypatch):
    monkeypatch.setattr(Config, "APP_PUBLIC_URL", "https://example.test")
    claim = _claim(found_item_name="<img src=x onerror=alert(1)>", property_name="Hotel <b>X</b>")
    _, _, html = cert.build_claim_certificate_email(claim)
    assert "<img src=x" not in html
    assert "&lt;img src=x onerror=alert(1)&gt;" in html
    assert "Hotel &lt;b&gt;X&lt;/b&gt;" in html


def test_send_certificate_uses_resend_and_records_outbox(monkeypatch):
    claim = _claim()
    monkeypatch.setattr(cert, "_load_claim", lambda claim_id: claim)
    monkeypatch.setattr(Config, "RESEND_API_KEY", "re_test_key")
    monkeypatch.setattr(Config, "SMTP_HOST", "")
    sent: list = []

    def fake_resend(to_email, subject, text_body, html_body):
        sent.append((to_email, subject))
        return "resend", "msg_123"

    monkeypatch.setattr(cert, "_send_via_resend", fake_resend)
    sink: list = []
    monkeypatch.setattr(cert, "get_conn", lambda: _FakeConn(sink))

    result = cert.send_claim_certificate(claim["id"])
    assert result["status"] == "sent"
    assert result["provider"] == "resend"
    assert result["to"] == "tamu@example.test"
    assert result["code"] == "STK-2026-ABC234"
    assert sent and sent[0][0] == "tamu@example.test" and "STK-2026-ABC234" in sent[0][1]
    assert len(sink) == 1
    sql, params = sink[0]
    assert "insert into public.email_outbox" in sql
    assert params[0] == cert.TEMPLATE and params[2] == "tamu@example.test"
    assert params[6] == "sent" and params[7] == "resend" and params[8] == "msg_123"
    assert "STK-2026-ABC234" in params[4] and "STK-2026-ABC234" in params[5]


def test_send_certificate_without_provider_records_not_configured(monkeypatch):
    monkeypatch.setattr(cert, "_load_claim", lambda claim_id: _claim())
    monkeypatch.setattr(Config, "RESEND_API_KEY", "")
    monkeypatch.setattr(Config, "SMTP_HOST", "")
    sink: list = []
    monkeypatch.setattr(cert, "get_conn", lambda: _FakeConn(sink))
    result = cert.send_claim_certificate("11111111-1111-1111-1111-111111111111")
    assert result["status"] == "not_configured"
    assert result["provider"] is None
    assert result["to"] == "tamu@example.test"
    sql, params = sink[0]
    assert params[6] == "not_configured" and params[7] is None
    assert "belum dikonfigurasi" in (result["error"] or "")


def test_send_certificate_provider_failure_is_captured(monkeypatch):
    monkeypatch.setattr(cert, "_load_claim", lambda claim_id: _claim())
    monkeypatch.setattr(Config, "RESEND_API_KEY", "re_test_key")
    monkeypatch.setattr(Config, "SMTP_HOST", "")

    def failing_resend(*_args, **_kwargs):
        raise RuntimeError("Resend HTTP 500: boom")

    monkeypatch.setattr(cert, "_send_via_resend", failing_resend)
    sink: list = []
    monkeypatch.setattr(cert, "get_conn", lambda: _FakeConn(sink))
    result = cert.send_claim_certificate("11111111-1111-1111-1111-111111111111")
    assert result["status"] == "failed"
    assert "500" in (result["error"] or "")
    assert sink[0][1][6] == "failed"


def test_send_certificate_without_email_is_skipped(monkeypatch):
    monkeypatch.setattr(cert, "_load_claim", lambda claim_id: _claim(contact_information={"phone": "+62 812"}))
    sink: list = []
    monkeypatch.setattr(cert, "get_conn", lambda: _FakeConn(sink))
    result = cert.send_claim_certificate("11111111-1111-1111-1111-111111111111")
    assert result["status"] == "skipped"
    assert result["to"] is None
    assert sink[0][1][6] == "skipped"


def test_send_certificate_skips_unapproved_claim(monkeypatch):
    monkeypatch.setattr(cert, "_load_claim", lambda claim_id: _claim(status="pending", certificate_code=None))
    result = cert.send_claim_certificate("11111111-1111-1111-1111-111111111111")
    assert result["status"] == "skipped"
