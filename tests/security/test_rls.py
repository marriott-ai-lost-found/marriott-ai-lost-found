"""Security tests: RLS & Storage policies diuji langsung melalui Supabase Data API
memakai JWT akun demo (bukan lewat backend).

Prasyarat: migrasi 001-005 diterapkan, seed_demo.py sudah dijalankan, backend/AI tidak wajib.
Jalankan: pytest tests/security -q
"""
from __future__ import annotations

import json
import sys
import uuid
from pathlib import Path

import psycopg
import pytest
import requests
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend" / "scripts"))
import seed_demo  # noqa: E402

ENV: dict[str, str] = {}
for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        k, v = line.split("=", 1)
        ENV[k.strip()] = v.strip()

SUPABASE_URL = ENV["SUPABASE_URL"].rstrip("/")
ANON = ENV["SUPABASE_ANON_KEY"]
PASSWORD = "Marriott#2026"
_seed_file = ROOT / "docs" / "seed_summary.json"

pytestmark = pytest.mark.skipif(not _seed_file.exists(), reason="seed_demo.py belum dijalankan")


def rest_headers(token: str | None = None) -> dict:
    h = {"apikey": ANON, "Content-Type": "application/json", "Prefer": "return=representation"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return h


def login(email: str) -> str:
    r = requests.post(
        f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
        headers={"apikey": ANON, "Content-Type": "application/json"},
        json={"email": email, "password": PASSWORD},
        timeout=25,
    )
    r.raise_for_status()
    return r.json()["access_token"]


def rest_get(path: str, token: str | None = None, params: dict | None = None) -> requests.Response:
    return requests.get(f"{SUPABASE_URL}/rest/v1/{path}", headers=rest_headers(token), params=params, timeout=25)


def rest_patch(path: str, token: str, body: dict, params: dict | None = None) -> requests.Response:
    return requests.patch(f"{SUPABASE_URL}/rest/v1/{path}", headers=rest_headers(token), params=params, json=body, timeout=25)


def rest_post(path: str, token: str, body: dict) -> requests.Response:
    return requests.post(f"{SUPABASE_URL}/rest/v1/{path}", headers=rest_headers(token), json=body, timeout=25)


@pytest.fixture(scope="module")
def ctx():
    seed = json.loads(_seed_file.read_text(encoding="utf-8"))
    with psycopg.connect(ENV["DATABASE_URL"], connect_timeout=25, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute("select id, email, role, property_id from public.profiles")
            profiles = {r["email"]: dict(r) for r in cur.fetchall()}
            cur.execute("select id, email from auth.users")
            auth_ids = {r["email"]: str(r["id"]) for r in cur.fetchall()}
            def clean(r: dict) -> dict:
                return {k: (str(v) if v is not None and not isinstance(v, (str, int, float, bool, dict, list)) else v) for k, v in dict(r).items()}

            cur.execute("select id, report_code, guest_id, property_id, image_url from public.lost_reports")
            reports = {r["report_code"]: clean(r) for r in cur.fetchall()}
            cur.execute("select id, item_code, property_id, image_url, status from public.found_items")
            items = {r["item_code"]: clean(r) for r in cur.fetchall()}
            cur.execute("select id, lost_report_id, found_item_id, guest_id, status from public.claims")
            claims = [clean(r) for r in cur.fetchall()]
            cur.execute("select id, property_code, property_name from public.properties")
            props = {r["property_code"]: clean(r) for r in cur.fetchall()}
        conn.rollback()
    demo_emails = {u[0] for u in seed_demo.USERS}
    tokens = {email: login(email) for email in demo_emails}
    demo_profiles = {e: p for e, p in profiles.items() if e in demo_emails}
    return {"seed": seed, "profiles": demo_profiles, "all_profiles": profiles, "auth_ids": auth_ids, "reports": reports, "items": items, "claims": claims, "props": props, "tokens": tokens}


def test_anon_cannot_read_any_table():
    for table in ["properties", "profiles", "lost_reports", "found_items", "match_results", "claims", "return_records", "notifications", "audit_logs", "item_embeddings"]:
        r = rest_get(table, params={"select": "*", "limit": 1})
        assert r.status_code in (401, 403), f"{table} bocor ke anon: {r.status_code} {r.text[:120]}"


def test_guest_sees_only_own_profile(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    r = rest_get("profiles", ayu, {"select": "id,email,role"})
    assert r.status_code == 200
    rows = r.json()
    assert [x["email"] for x in rows] == ["guest.ayu@marriott-demo.test"]


def test_guest_cannot_escalate_role_or_property(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    ayu_id = ctx["auth_ids"]["guest.ayu@marriott-demo.test"]
    bali_id = ctx["props"]["MAR-BALI"]["id"]
    r = rest_patch("profiles", ayu, {"role": "global_manager"}, {"id": f"eq.{ayu_id}"})
    assert r.status_code in (400, 403), r.text[:200]
    r = rest_patch("profiles", ayu, {"property_id": bali_id}, {"id": f"eq.{ayu_id}"})
    assert r.status_code in (400, 403), r.text[:200]
    # Pastikan di database tidak berubah
    check = rest_get("profiles", ayu, {"select": "role,property_id", "id": f"eq.{ayu_id}"}).json()[0]
    assert check["role"] == "guest" and check["property_id"] is None


def test_guest_can_update_own_name_but_not_email(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    ayu_id = ctx["auth_ids"]["guest.ayu@marriott-demo.test"]
    r = rest_patch("profiles", ayu, {"full_name": "Ayu Wijaya"}, {"id": f"eq.{ayu_id}"})
    assert r.status_code == 200, r.text[:200]
    r = rest_patch("profiles", ayu, {"email": "hacker@example.com"}, {"id": f"eq.{ayu_id}"})
    assert r.status_code in (400, 403), r.text[:200]


def test_guest_cannot_read_other_guests_reports_or_found_items(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    daniel_id = ctx["auth_ids"]["guest.daniel@marriott-demo.test"]
    r = rest_get("lost_reports", ayu, {"select": "guest_id,report_code"})
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) > 0 and all(x["guest_id"] == ctx["auth_ids"]["guest.ayu@marriott-demo.test"] for x in rows)
    # laporan milik Daniel tidak terlihat
    daniel_report = next(iter(ctx["reports"].values()))
    r2 = rest_get("lost_reports", ayu, {"select": "id", "guest_id": f"eq.{daniel_id}"})
    assert r2.json() == []
    # found items tidak boleh terlihat oleh guest
    r3 = rest_get("found_items", ayu, {"select": "id,item_code"})
    assert r3.status_code == 200 and r3.json() == []


def test_guest_cannot_forge_report_for_other_guest(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    daniel = ctx["auth_ids"]["guest.daniel@marriott-demo.test"]
    bali = ctx["props"]["MAR-BALI"]["id"]
    r = rest_post("lost_reports", ayu, {"report_code": "", "guest_id": daniel, "property_id": bali, "item_name": "x", "category": "Other", "description": "forged report attempt", "lost_date": "2026-12-01"})
    assert r.status_code in (401, 403), r.text[:200]


def test_housekeeping_property_isolation(ctx):
    hk_jkt = ctx["tokens"]["hk.jakarta@marriott-demo.test"]
    r = rest_get("lost_reports", hk_jkt, {"select": "property_id,report_code"})
    assert r.status_code == 200
    jkt = ctx["props"]["MAR-JKT"]["id"]
    rows = r.json()
    assert len(rows) > 0 and all(x["property_id"] == jkt for x in rows)
    r2 = rest_get("found_items", hk_jkt, {"select": "property_id,item_code"})
    rows2 = r2.json()
    assert len(rows2) > 0 and all(x["property_id"] == jkt for x in rows2)
    # housekeeping boleh MELIHAT klaim hanya untuk found item di propertinya (RLS policy "authorized staff"),
    # tetapi tidak boleh melihat audit_logs; verifikasi backend tetap menolak housekeeping meninjau klaim.
    jkt_item_ids = {it["id"] for it in ctx["items"].values() if it["property_id"] == jkt}
    claim_rows = rest_get("claims", hk_jkt, {"select": "id,found_item_id"}).json()
    assert all(c["found_item_id"] in jkt_item_ids for c in claim_rows), claim_rows
    assert rest_get("audit_logs", hk_jkt, {"select": "id"}).json() == []


def test_housekeeping_cannot_insert_found_item_in_other_property(ctx):
    hk_bali = ctx["tokens"]["hk.bali@marriott-demo.test"]
    jkt = ctx["props"]["MAR-JKT"]["id"]
    hk_id = ctx["auth_ids"]["hk.bali@marriott-demo.test"]
    r = rest_post("found_items", hk_bali, {"item_code": "", "recorded_by": hk_id, "property_id": jkt, "item_name": "forged", "category": "Other", "description": "forged item", "found_date": "2026-12-01", "image_url": "x/y.jpg"})
    assert r.status_code in (401, 403), r.text[:200]


def test_admin_cannot_update_other_property_claim(ctx):
    admin_jkt = ctx["tokens"]["admin.jakarta@marriott-demo.test"]
    # cari klaim yang found item-nya di Bali (bukan properti admin Jakarta)
    with psycopg.connect(ENV["DATABASE_URL"], connect_timeout=25, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute("""select c.id from public.claims c join public.found_items fi on fi.id = c.found_item_id
                           where fi.property_id = %s limit 1""", (ctx["props"]["MAR-BALI"]["id"],))
            row = cur.fetchone()
        conn.rollback()
    assert row, "butuh minimal satu klaim pada found item properti Bali"
    r = rest_patch("claims", admin_jkt, {"review_notes": "hacked"}, {"id": f"eq.{row['id']}"})
    # RLS: 0 baris terpengaruh -> 200 [] atau 403
    assert r.status_code == 403 or (r.status_code == 200 and r.json() == []), r.text[:200]
    with psycopg.connect(ENV["DATABASE_URL"], connect_timeout=25, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute("select review_notes from public.claims where id = %s", (row["id"],))
            notes = cur.fetchone()["review_notes"]
        conn.rollback()
    assert notes != "hacked"


def test_admin_cannot_read_other_property_reports_or_profiles(ctx):
    admin_jkt = ctx["tokens"]["admin.jakarta@marriott-demo.test"]
    jkt = ctx["props"]["MAR-JKT"]["id"]
    rows = rest_get("lost_reports", admin_jkt, {"select": "property_id"}).json()
    assert all(x["property_id"] == jkt for x in rows)
    profiles = rest_get("profiles", admin_jkt, {"select": "id,email,role,property_id"}).json()
    # hanya diri sendiri + staf properti yang sama (tanpa guest lain / properti lain)
    for p in profiles:
        if p["id"] == ctx["auth_ids"]["admin.jakarta@marriott-demo.test"]:
            continue
        assert p["role"] in ("housekeeping", "admin") and p["property_id"] == jkt, p


def test_global_manager_can_read_all_properties(ctx):
    gm = ctx["tokens"]["manager@marriott-demo.test"]
    rows = rest_get("lost_reports", gm, {"select": "property_id"}).json()
    assert len({r["property_id"] for r in rows}) >= 2
    profs = rest_get("profiles", gm, {"select": "id"}).json()
    assert len(profs) >= len(ctx["profiles"])


def test_notifications_are_private(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    ayu_id = ctx["auth_ids"]["guest.ayu@marriott-demo.test"]
    rows = rest_get("notifications", ayu, {"select": "user_id"}).json()
    assert len(rows) > 0 and all(x["user_id"] == ayu_id for x in rows)
    assert rest_get("audit_logs", ayu, {"select": "id"}).json() == []


def test_item_embeddings_hidden_from_clients(ctx):
    gm = ctx["tokens"]["manager@marriott-demo.test"]
    r = rest_get("item_embeddings", gm, {"select": "id"})
    assert r.status_code in (401, 403, 404) or r.json() == [], r.text[:200]


def _sign(token: str, bucket: str, path: str) -> requests.Response:
    return requests.post(
        f"{SUPABASE_URL}/storage/v1/object/sign/{bucket}/{path}",
        headers={"apikey": ANON, "Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json={"expiresIn": 60},
        timeout=25,
    )


def test_storage_lost_image_access_policy(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    admin_bali = ctx["tokens"]["admin.bali@marriott-demo.test"]
    admin_jkt = ctx["tokens"]["admin.jakarta@marriott-demo.test"]
    hk_bali = ctx["tokens"]["hk.bali@marriott-demo.test"]
    gm = ctx["tokens"]["manager@marriott-demo.test"]
    bali_report = next((r for r in ctx["reports"].values() if r["image_url"] and r["property_id"] == ctx["props"]["MAR-BALI"]["id"]), None)
    assert bali_report, "butuh laporan dengan foto di properti Bali"
    path = bali_report["image_url"]
    # pemilik & staf properti terkait & GM boleh membuat signed URL
    assert _sign(ayu, "lost-item-images", path).status_code == 200
    assert _sign(admin_bali, "lost-item-images", path).status_code == 200
    assert _sign(hk_bali, "lost-item-images", path).status_code == 200
    assert _sign(gm, "lost-item-images", path).status_code == 200
    # staf properti lain & guest lain tidak boleh
    assert _sign(admin_jkt, "lost-item-images", path).status_code != 200
    daniel = ctx["tokens"]["guest.daniel@marriott-demo.test"]
    assert _sign(daniel, "lost-item-images", path).status_code != 200


def test_storage_found_image_access_policy(ctx):
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    daniel = ctx["tokens"]["guest.daniel@marriott-demo.test"]
    hk_jkt = ctx["tokens"]["hk.jakarta@marriott-demo.test"]
    hk_bali = ctx["tokens"]["hk.bali@marriott-demo.test"]
    admin_bali = ctx["tokens"]["admin.bali@marriott-demo.test"]
    gm = ctx["tokens"]["manager@marriott-demo.test"]
    backpack = next(it for it in ctx["items"].values() if it["item_code"] == "FND-2026-0011")
    # staf (lintas properti) & GM boleh melihat semua foto barang temuan
    assert _sign(hk_jkt, "found-item-images", backpack["image_url"]).status_code == 200
    assert _sign(admin_bali, "found-item-images", backpack["image_url"]).status_code == 200
    assert _sign(gm, "found-item-images", backpack["image_url"]).status_code == 200
    # Guest Ayu BOLEH melihat foto barang temuan yang menjadi kandidat match laporannya (backpack)
    assert _sign(ayu, "found-item-images", backpack["image_url"]).status_code == 200

    # Objek uji yang TIDAK terkait match mana pun: diunggah housekeeping Bali ke folder propertinya.
    hk_id = ctx["auth_ids"]["hk.bali@marriott-demo.test"]
    bali_id = ctx["props"]["MAR-BALI"]["id"]
    test_path = f"{bali_id}/{hk_id}/unlinked-{uuid.uuid4().hex[:10]}.jpg"
    up = requests.post(
        f"{SUPABASE_URL}/storage/v1/object/found-item-images/{test_path}",
        headers={"apikey": ANON, "Authorization": f"Bearer {hk_bali}", "Content-Type": "image/jpeg"},
        data=b"\xff\xd8\xff\xe0" + b"0" * 2048, timeout=25,
    )
    assert up.status_code in (200, 201), up.text[:200]
    try:
        # Guest tidak boleh membaca objek barang temuan yang bukan kandidat match laporannya
        assert _sign(ayu, "found-item-images", test_path).status_code != 200
        assert _sign(daniel, "found-item-images", test_path).status_code != 200
        # Staf properti & GM tetap boleh
        assert _sign(admin_bali, "found-item-images", test_path).status_code == 200
        assert _sign(gm, "found-item-images", test_path).status_code == 200
    finally:
        requests.delete(
            f"{SUPABASE_URL}/storage/v1/object/found-item-images/{test_path}",
            headers={"apikey": ANON, "Authorization": f"Bearer {hk_bali}"}, timeout=25,
        )


def test_storage_upload_restricted_to_own_folder(ctx):
    admin_bali = ctx["tokens"]["admin.bali@marriott-demo.test"]
    ayu = ctx["tokens"]["guest.ayu@marriott-demo.test"]
    ayu_id = ctx["auth_ids"]["guest.ayu@marriott-demo.test"]
    bali = ctx["props"]["MAR-BALI"]["id"]
    # admin bukan guest -> tidak boleh upload lost-item-images
    r = requests.post(
        f"{SUPABASE_URL}/storage/v1/object/lost-item-images/{ayu_id}/{bali}/forged.jpg",
        headers={"apikey": ANON, "Authorization": f"Bearer {admin_bali}", "Content-Type": "image/jpeg"},
        data=b"\xff\xd8\xfffake", timeout=25,
    )
    assert r.status_code in (400, 403), r.text[:200]


def test_no_secret_in_frontend_config():
    fe_env = (ROOT / "frontend" / ".env").read_text(encoding="utf-8")
    assert "sb_secret" not in fe_env and "SERVICE_ROLE" not in fe_env and "DATABASE_URL" not in fe_env
    gitignore = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert ".env" in gitignore
