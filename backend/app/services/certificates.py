"""Surat Tanda Kehilangan (STK) untuk klaim yang disetujui + pengiriman email.

Kode verifikasi unik (STK-YYYY-XXXXXX) dibuat sekali saat admin menyetujui klaim.
Tamu membawa surat (cetak/PDF dari halaman pelacakan) atau menyebutkan kode tersebut
ke resepsionis sebagai bukti kepemilikan yang sudah diverifikasi petugas.

Pengiriman email memakai Resend (RESEND_API_KEY) atau SMTP (SMTP_HOST). Bila keduanya
belum dikonfigurasi, surat tetap dicatat di public.email_outbox dengan status
'not_configured' agar bisa dikirim ulang setelah penyedia email diatur.
"""
from __future__ import annotations

import html
import json
import logging
import secrets
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage

import requests

from ..config import Config
from ..db import fetch_one, get_conn
from ..utils.validation import is_uuid

logger = logging.getLogger(__name__)

TEMPLATE = "claim_certificate"
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
_MONTHS_ID = (
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
)
_RETURN_LABELS = {
    "claim_approved": "Klaim disetujui",
    "preparing_for_return": "Sedang disiapkan",
    "ready_for_collection": "Siap diambil di resepsionis",
    "shipped": "Sedang dikirim",
    "returned_to_guest": "Sudah dikembalikan ke tamu",
    "closed": "Selesai",
}


def generate_certificate_code(year: int | None = None) -> str:
    """Kode verifikasi acak yang mudah dibaca/disebutkan (tanpa 0/O/1/I)."""
    y = year or datetime.now(timezone.utc).year
    return f"STK-{y}-{''.join(secrets.choice(_CODE_ALPHABET) for _ in range(6))}"


def generate_unique_certificate_code() -> str:
    for _ in range(8):
        code = generate_certificate_code()
        if not fetch_one("select 1 as ok from public.claims where certificate_code = %s", (code,)):
            return code
    # Fallback praktis (peluang tabrakan sangat kecil): 8 karakter heksadesimal.
    return f"STK-{datetime.now(timezone.utc).year}-{secrets.token_hex(4).upper()[:8]}"


def _contact(claim: dict) -> dict:
    ci = claim.get("contact_information") or {}
    if isinstance(ci, str):
        try:
            ci = json.loads(ci)
        except ValueError:
            ci = {}
    return ci if isinstance(ci, dict) else {}


def recipient_email(claim: dict) -> str | None:
    """Email tujuan: kontak yang diisi tamu (anonim) atau email akun tamu terdaftar."""
    if claim.get("is_anonymous"):
        email = str(_contact(claim).get("email") or "").strip()
    else:
        email = str(claim.get("guest_email") or "").strip()
    return email or None


def owner_display_name(claim: dict) -> str:
    if claim.get("is_anonymous"):
        return "Pemilik barang terverifikasi"
    return str(claim.get("guest_name") or "Tamu").strip()


def _format_issued(value) -> str:
    if not value:
        return "-"
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return value
    if value.tzinfo is not None:
        value = value.astimezone(timezone.utc)
    return f"{value.day} {_MONTHS_ID[value.month - 1]} {value.year}, {value.strftime('%H:%M')} UTC"


def _load_claim(claim_id: str) -> dict | None:
    if not is_uuid(claim_id):
        return None
    return fetch_one(
        """select c.id, c.status, c.certificate_code, c.certificate_issued_at, c.reviewed_at,
                  c.guest_id, c.lost_report_id, c.found_item_id,
                  lr.report_code, lr.tracking_token, lr.is_anonymous, lr.contact_information,
                  fi.item_code, fi.item_name as found_item_name, fi.storage_location,
                  fp.property_name, fp.city as property_city, fp.country as property_country,
                  gp.full_name as guest_name, gp.email as guest_email,
                  rr.return_status, rr.return_method
           from public.claims c
           join public.lost_reports lr on lr.id = c.lost_report_id
           join public.found_items fi on fi.id = c.found_item_id
           join public.properties fp on fp.id = fi.property_id
           join public.profiles gp on gp.id = c.guest_id
           left join public.return_records rr on rr.claim_id = c.id
           where c.id = %s""",
        (claim_id,),
    )


def build_claim_certificate_email(claim: dict) -> tuple[str, str, str]:
    """Susun (subject, text_body, html_body) Surat Tanda Kehilangan untuk email."""
    code = str(claim.get("certificate_code") or "")
    item_name = str(claim.get("found_item_name") or "Barang temuan")
    item_code = str(claim.get("item_code") or "-")
    report_code = str(claim.get("report_code") or "-")
    prop = ", ".join(p for p in (claim.get("property_name"), claim.get("property_city"), claim.get("property_country")) if p) or "-"
    owner = owner_display_name(claim)
    issued = _format_issued(claim.get("certificate_issued_at") or claim.get("reviewed_at"))
    status_label = _RETURN_LABELS.get(str(claim.get("return_status") or ""), "Klaim disetujui")
    method_label = "Diambil di properti (pickup)" if (claim.get("return_method") or "pickup") == "pickup" else "Dikirim (shipping)"
    public_url = Config.APP_PUBLIC_URL
    if claim.get("is_anonymous") and claim.get("tracking_token"):
        track_url = f"{public_url}/track/{claim['tracking_token']}"
    else:
        track_url = f"{public_url}/login"

    subject = f"[Marriott Bonvoy Lost & Found] Surat Tanda Kehilangan {code} — {item_name}"

    text_body = "\n".join(
        [
            "SURAT TANDA KEHILANGAN BARANG",
            "Marriott Bonvoy · Lost & Found",
            "",
            f"Kode verifikasi : {code}",
            f"Nama pemilik    : {owner}",
            f"Nama barang     : {item_name} (kode temuan {item_code})",
            f"Kode laporan    : {report_code}",
            f"Properti        : {prop}",
            f"Disetujui pada  : {issued}",
            f"Metode          : {method_label}",
            f"Status          : {status_label}",
            "",
            "Tunjukkan surat ini (cetak atau tampilkan di ponsel) beserta identitas resmi",
            "(KTP/paspor) kepada resepsionis untuk mengambil barang. Resepsionis akan",
            "mencocokkan kode verifikasi di atas dengan data klaim di sistem.",
            "",
            f"Surat juga tersedia di halaman pelacakan: {track_url}",
            "",
            "Dokumen ini dibuat otomatis oleh sistem prototipe akademik Marriott Bonvoy Lost & Found AI.",
        ]
    )

    e = html.escape
    row_style = "padding:10px 0;border-bottom:1px solid #EEEEEE;font-size:14px;color:#1C1C1C;"
    label_style = "padding:10px 0;border-bottom:1px solid #EEEEEE;font-size:12px;color:#707070;width:170px;vertical-align:top;"
    html_body = f"""\
<!doctype html>
<html lang="id"><body style="margin:0;padding:0;background:#F4F4F4;font-family:Arial,Helvetica,sans-serif;color:#1C1C1C;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F4;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #E3E3E3;border-radius:16px;overflow:hidden;">
  <tr><td style="padding:22px 28px;border-bottom:1px solid #EEEEEE;">
    <span style="display:inline-block;background:#141414;color:#FFFFFF;padding:8px 12px;font-weight:bold;letter-spacing:2px;font-size:14px;">MARRIOTT<br><span style="font-size:17px;letter-spacing:1.5px;">BONVOY</span></span>
    <span style="float:right;font-size:11px;letter-spacing:1.5px;color:#707070;padding-top:14px;">LOST &amp; FOUND</span>
  </td></tr>
  <tr><td style="padding:28px;">
    <p style="margin:0;font-size:12px;letter-spacing:1.5px;color:#C95A3A;font-weight:bold;">SURAT TANDA KEHILANGAN</p>
    <h1 style="margin:8px 0 6px;font-size:26px;line-height:1.2;">Surat Tanda Kehilangan Barang</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#555555;">Klaim Anda telah disetujui oleh petugas hotel. Bawa surat ini atau sebutkan kode verifikasi di bawah kepada resepsionis sebagai bukti kepemilikan yang sudah diverifikasi.</p>
    <div style="border:1px dashed #1C1C1C;border-radius:12px;padding:16px 20px;margin:0 0 22px;text-align:center;">
      <div style="font-size:11px;letter-spacing:1.4px;color:#707070;font-weight:bold;">KODE VERIFIKASI</div>
      <div style="font-family:Consolas,Menlo,monospace;font-size:28px;font-weight:bold;letter-spacing:3px;margin-top:6px;color:#1C1C1C;">{e(code)}</div>
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EEEEEE;">
      <tr><td style="{label_style}">Nama pemilik</td><td style="{row_style}">{e(owner)}</td></tr>
      <tr><td style="{label_style}">Nama barang</td><td style="{row_style}"><b>{e(item_name)}</b> <span style="color:#707070;font-family:Consolas,Menlo,monospace;font-size:12px;">({e(item_code)})</span></td></tr>
      <tr><td style="{label_style}">Kode laporan</td><td style="{row_style}"><span style="font-family:Consolas,Menlo,monospace;">{e(report_code)}</span></td></tr>
      <tr><td style="{label_style}">Properti</td><td style="{row_style}">{e(prop)}</td></tr>
      <tr><td style="{label_style}">Disetujui pada</td><td style="{row_style}">{e(issued)}</td></tr>
      <tr><td style="{label_style}">Metode</td><td style="{row_style}">{e(method_label)}</td></tr>
      <tr><td style="{label_style}">Status</td><td style="{row_style}">{e(status_label)}</td></tr>
    </table>
    <div style="margin-top:22px;background:#FAFAFA;border-radius:12px;padding:14px 16px;font-size:13px;line-height:1.6;color:#555555;">
      <b style="color:#1C1C1C;">Cara mengambil barang:</b><br>
      1. Datang ke resepsionis <b style="color:#1C1C1C;">{e(str(claim.get("property_name") or "hotel"))}</b> pada jam layanan.<br>
      2. Tunjukkan surat ini (cetak atau tampilkan di ponsel) atau sebutkan kode <b style="font-family:Consolas,Menlo,monospace;color:#1C1C1C;">{e(code)}</b>.<br>
      3. Tunjukkan identitas resmi (KTP/paspor). Petugas mencocokkan kode dengan data klaim di sistem sebelum menyerahkan barang.
    </div>
    <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#555555;">Lihat status &amp; surat Anda kapan saja di halaman pelacakan:<br><a href="{e(track_url)}" style="color:#1C1C1C;font-weight:bold;">{e(track_url)}</a></p>
  </td></tr>
  <tr><td style="padding:16px 28px;border-top:1px solid #EEEEEE;font-size:11px;line-height:1.5;color:#8A8A8A;">Dokumen dibuat otomatis oleh prototipe akademik Marriott Bonvoy AI Lost &amp; Found Matching System. Bukan sistem resmi Marriott International.</td></tr>
</table>
</td></tr></table>
</body></html>"""
    return subject, text_body, html_body


def _send_via_resend(to_email: str, subject: str, text_body: str, html_body: str) -> tuple[str, str]:
    resp = requests.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {Config.RESEND_API_KEY}", "Content-Type": "application/json"},
        json={"from": Config.EMAIL_FROM, "to": [to_email], "subject": subject, "html": html_body, "text": text_body},
        timeout=20,
    )
    if resp.status_code >= 400:
        raise RuntimeError(f"Resend HTTP {resp.status_code}: {resp.text[:300]}")
    data = resp.json() if resp.content else {}
    return "resend", str(data.get("id") or "")


def _send_via_smtp(to_email: str, subject: str, text_body: str, html_body: str) -> tuple[str, str]:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = Config.SMTP_FROM or Config.EMAIL_FROM
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")
    if Config.SMTP_USE_SSL:
        with smtplib.SMTP_SSL(Config.SMTP_HOST, Config.SMTP_PORT, timeout=20) as server:
            if Config.SMTP_USER:
                server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
            server.send_message(msg)
    else:
        with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT, timeout=20) as server:
            server.ehlo()
            try:
                server.starttls()
                server.ehlo()
            except smtplib.SMTPException:
                pass
            if Config.SMTP_USER:
                server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
            server.send_message(msg)
    return "smtp", ""


def send_claim_certificate(claim_id: str) -> dict:
    """Kirim Surat Tanda Kehilangan ke email tamu dan catat hasilnya di email_outbox.

    Tidak pernah melempar exception: kegagalan email tidak boleh menggagalkan persetujuan klaim.
    """
    result: dict = {"status": "failed", "to": None, "code": None, "provider": None, "error": None}
    try:
        claim = _load_claim(claim_id)
        if not claim or str(claim.get("status")) != "approved" or not claim.get("certificate_code"):
            result.update(status="skipped", error="claim_not_approved_or_no_certificate")
            return result
        code = str(claim["certificate_code"])
        to_email = recipient_email(claim)
        subject, text_body, html_body = build_claim_certificate_email(claim)
        provider = None
        provider_id = None
        error = None

        if not to_email:
            status = "skipped"
            error = "Tamu tidak mencantumkan alamat email; surat tersedia di halaman pelacakan."
        elif Config.RESEND_API_KEY:
            provider = "resend"
            try:
                _, provider_id = _send_via_resend(to_email, subject, text_body, html_body)
                status = "sent"
            except Exception as exc:  # noqa: BLE001
                status = "failed"
                error = str(exc)[:500]
                logger.warning("Resend gagal mengirim surat %s: %s", code, error)
        elif Config.SMTP_HOST:
            provider = "smtp"
            try:
                _, provider_id = _send_via_smtp(to_email, subject, text_body, html_body)
                status = "sent"
            except Exception as exc:  # noqa: BLE001
                status = "failed"
                error = str(exc)[:500]
                logger.warning("SMTP gagal mengirim surat %s: %s", code, error)
        else:
            status = "not_configured"
            error = "Penyedia email belum dikonfigurasi (RESEND_API_KEY atau SMTP_HOST)."

        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """insert into public.email_outbox
                        (template, claim_id, to_email, subject, body_text, body_html, status, provider,
                         provider_message_id, error, sent_at)
                       values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                               case when %s = 'sent' then now() else null end)""",
                    (
                        TEMPLATE, claim_id, to_email, subject, text_body, html_body,
                        status, provider, provider_id, error, status,
                    ),
                )
        result.update(status=status, to=to_email, code=code, provider=provider, error=error)
        return result
    except Exception as exc:  # noqa: BLE001
        logger.exception("Gagal memproses surat tanda kehilangan untuk klaim %s: %s", claim_id, exc)
        result["status"] = "failed"
        result["error"] = str(exc)[:500]
        return result
