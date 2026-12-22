"""Seed data demo Marriott AI Lost & Found melalui API (end-to-end).

Prasyarat: backend (port 5000) dan ai-service (port 8001) berjalan, .env terisi.
Jalankan:  python backend/scripts/seed_demo.py

Langkah:
  1. Upsert properti & akun demo (Auth via SQL admin, password di-hash bcrypt oleh pgcrypto).
  2. Unduh foto contoh (Wikimedia Commons, fallback picsum) ke seed_assets/.
  3. Login tiap akun via Supabase Auth -> access token.
  4. Housekeeping membuat found items (multipart + foto).
  5. Guest membuat lost reports, lalu menjalankan AI matching.
  6. Admin properti meninjau kandidat, tamu klaim, admin memutuskan, pengembalian diproses.
  7. Backdate sebagian data agar tren 6 bulan terisi.
"""
from __future__ import annotations

import io
import json
import sys
import time
import urllib.parse
import uuid
from datetime import date, timedelta
from pathlib import Path

import psycopg
import requests
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[2]
BACKEND_URL = "http://127.0.0.1:5000/api"
ASSETS = ROOT / "seed_assets"
PASSWORD = "Marriott#2026"
NS = uuid.UUID("8f6b1d2c-3a4e-4c5d-9b6f-0a1b2c3d4e5f")

env: dict[str, str] = {}
for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()

SUPABASE_URL = env["SUPABASE_URL"].rstrip("/")
ANON_KEY = env["SUPABASE_ANON_KEY"]


def uid(name: str) -> str:
    return str(uuid.uuid5(NS, name))


PROPERTIES = [
    ("MAR-BALI", "Bali Nusa Dua Resort & Spa", "Indonesia", "Bali", "Kawasan ITDC Nusa Dua, Badung", "Asia/Makassar"),
    ("MAR-JKT", "Jakarta Sudirman Grand Hotel", "Indonesia", "Jakarta", "Jl. Jenderal Sudirman Kav. 52, Jakarta", "Asia/Jakarta"),
    ("MAR-SIN", "Singapore Marina Bay Hotel", "Singapore", "Singapore", "8 Marina View, Marina Bay", "Asia/Singapore"),
    ("MAR-TYO", "Tokyo Ginza Hotel", "Japan", "Tokyo", "4-6-1 Ginza, Chuo City, Tokyo", "Asia/Tokyo"),
    ("MAR-SYD", "Sydney Harbour Hotel", "Australia", "Sydney", "100 George Street, Sydney NSW", "Australia/Sydney"),
    ("MAR-LON", "London Kensington Hotel", "United Kingdom", "London", "120 Cromwell Road, Kensington, London", "Europe/London"),
]

USERS = [
    ("guest.ayu@marriott-demo.test", "Ayu Wijaya", "guest", None, "+62 812 1000 1001"),
    ("guest.daniel@marriott-demo.test", "Daniel Tan", "guest", None, "+62 812 2000 2002"),
    ("hk.bali@marriott-demo.test", "Wayan Putra", "housekeeping", "MAR-BALI", "+62 812 3000 3001"),
    ("hk.jakarta@marriott-demo.test", "Rina Lestari", "housekeeping", "MAR-JKT", "+62 812 3000 3002"),
    ("hk.singapore@marriott-demo.test", "Wei Ling Ong", "housekeeping", "MAR-SIN", "+65 8000 3003"),
    ("hk.tokyo@marriott-demo.test", "Haruto Sato", "housekeeping", "MAR-TYO", "+81 80 3000 3004"),
    ("hk.sydney@marriott-demo.test", "Olivia Brown", "housekeeping", "MAR-SYD", "+61 400 300 305"),
    ("hk.london@marriott-demo.test", "James Carter", "housekeeping", "MAR-LON", "+44 7700 300306"),
    ("admin.bali@marriott-demo.test", "Putu Santika", "admin", "MAR-BALI", "+62 812 4000 4001"),
    ("admin.jakarta@marriott-demo.test", "Budi Hartono", "admin", "MAR-JKT", "+62 812 4000 4002"),
    ("admin.singapore@marriott-demo.test", "Grace Lim", "admin", "MAR-SIN", "+65 8000 4003"),
    ("admin.tokyo@marriott-demo.test", "Yuki Tanaka", "admin", "MAR-TYO", "+81 80 4000 4004"),
    ("admin.sydney@marriott-demo.test", "Liam Wilson", "admin", "MAR-SYD", "+61 400 400 405"),
    ("admin.london@marriott-demo.test", "Charlotte Evans", "admin", "MAR-LON", "+44 7700 400406"),
    ("manager@marriott-demo.test", "Sari Dewi", "global_manager", None, "+62 812 5000 5001"),
]


def db():
    return psycopg.connect(env["DATABASE_URL"], connect_timeout=25, row_factory=dict_row)


def ensure_properties(conn) -> dict[str, str]:
    ids: dict[str, str] = {}
    with conn.cursor() as cur:
        for code, name, country, city, address, tz in PROPERTIES:
            pid = uid(f"property:{code}")
            cur.execute(
                """insert into public.properties (id, property_code, property_name, country, city, address, timezone)
                   values (%s, %s, %s, %s, %s, %s, %s)
                   on conflict (property_code) do update set property_name = excluded.property_name,
                       country = excluded.country, city = excluded.city, address = excluded.address, timezone = excluded.timezone
                   returning id""",
                (pid, code, name, country, city, address, tz),
            )
            ids[code] = str(cur.fetchone()["id"])
    conn.commit()
    return ids


def ensure_users(conn, prop_ids: dict[str, str]) -> dict[str, str]:
    ids: dict[str, str] = {}
    with conn.cursor() as cur:
        for email, full_name, role, prop_code, phone in USERS:
            cur.execute("select id from auth.users where email = %s", (email,))
            existing = cur.fetchone()
            if existing:
                user_id = str(existing["id"])
            else:
                user_id = uid(f"user:{email}")
                cur.execute(
                    """insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                           raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token,
                           email_change_token_new, recovery_token, email_change, phone)
                       values ('00000000-0000-0000-0000-000000000000', %s, 'authenticated', 'authenticated', %s,
                           crypt(%s, gen_salt('bf', 10)), now(), %s, %s, now(), now(), '', '', '', '', %s)""",
                    (
                        user_id, email, PASSWORD,
                        json.dumps({"provider": "email", "providers": ["email"]}),
                        json.dumps({"full_name": full_name}), phone,
                    ),
                )
                cur.execute(
                    """insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                       values (%s, %s, %s, 'email', now(), now(), now())""",
                    (user_id, user_id, json.dumps({"sub": user_id, "email": email, "email_verified": True, "phone_verified": False})),
                )
            prop_id = prop_ids.get(prop_code) if prop_code else None
            cur.execute(
                """update public.profiles set full_name = %s, phone = %s, role = %s, property_id = %s, email = %s where id = %s""",
                (full_name, phone, role, prop_id, email, user_id),
            )
            ids[email] = user_id
    conn.commit()
    return ids


def login(email: str) -> str:
    resp = requests.post(
        f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
        headers={"apikey": ANON_KEY, "Content-Type": "application/json"},
        json={"email": email, "password": PASSWORD},
        timeout=30,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"Login gagal untuk {email}: {resp.status_code} {resp.text[:200]}")
    return resp.json()["access_token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ----------------------------- Gambar contoh --------------------------------
UA = {"User-Agent": "MarriottLostFoundAcademicDemo/1.0 (UAS academic prototype; contact: demo@marriott-demo.test) python-requests"}


def wikimedia_image(query: str, index: int, dest: Path, session: requests.Session) -> bool:
    if dest.exists() and dest.stat().st_size > 5000:
        return True
    params = {
        "action": "query", "generator": "search", "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": "6",
        "gsrlimit": "10", "prop": "imageinfo", "iiprop": "url|mime|size", "iiurlwidth": "800", "format": "json",
    }
    for attempt in range(4):
        try:
            time.sleep(1.2 + attempt)  # hormati rate limit Wikimedia API
            r = session.get("https://commons.wikimedia.org/w/api.php", params=params, timeout=30, headers=UA)
            if r.status_code != 200:
                print(f"  wikimedia '{query}' HTTP {r.status_code} (percobaan {attempt + 1})")
                continue
            try:
                payload = r.json()
            except ValueError:
                print(f"  wikimedia '{query}' respons bukan JSON (percobaan {attempt + 1})")
                continue
            pages = sorted(payload.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
            candidates = []
            for pg in pages:
                ii = (pg.get("imageinfo") or [{}])[0]
                url = ii.get("thumburl")
                if url and ii.get("mime") in ("image/jpeg", "image/png", "image/webp"):
                    candidates.append(url)
            if not candidates:
                return False
            idx = index if index < len(candidates) else 0
            time.sleep(0.8)
            img = session.get(candidates[idx], timeout=45, headers=UA)
            ctype = img.headers.get("Content-Type", "")
            if img.status_code == 200 and ctype.startswith("image/") and len(img.content) > 5000:
                dest.write_bytes(img.content)
                return True
            print(f"  wikimedia '{query}' unduh gambar gagal: HTTP {img.status_code} {ctype}")
        except Exception as exc:  # noqa: BLE001
            print(f"  wikimedia '{query}' error: {exc} (percobaan {attempt + 1})")
    return False


def openverse_image(query: str, index: int, dest: Path, session: requests.Session) -> bool:
    """Sumber utama: Openverse API (gambar CC berlisensi, pencarian semantik)."""
    if dest.exists() and dest.stat().st_size > 5000:
        return True
    for attempt in range(3):
        try:
            r = session.get(
                "https://api.openverse.org/v1/images/",
                params={"q": query, "page_size": 8},
                headers={"User-Agent": "MarriottLostFoundAcademicDemo/1.0"},
                timeout=30,
            )
            if r.status_code != 200:
                time.sleep(2 + attempt)
                continue
            results = [x for x in r.json().get("results", []) if x.get("thumbnail") or x.get("url")]
            if not results:
                return False
            item = results[index % len(results)]
            url = item.get("thumbnail") or item.get("url")
            time.sleep(0.4)
            img = session.get(url, timeout=40, headers={"User-Agent": "MarriottLostFoundAcademicDemo/1.0"})
            if img.status_code == 200 and img.headers.get("Content-Type", "").startswith("image/") and len(img.content) > 5000:
                dest.write_bytes(img.content)
                return True
        except Exception as exc:  # noqa: BLE001
            print(f"  openverse '{query}' error: {exc} (percobaan {attempt + 1})")
            time.sleep(1.5)
    return False


COMMONS_CATEGORY = {
    "backpack_lost": ("Category:Backpacks", 0), "backpack_found": ("Category:Backpacks", 1), "backpack_other": ("Category:Backpacks", 3),
    "camera_found": ("Category:Digital cameras", 0), "camera_lost": ("Category:Digital cameras", 3),
    "sunglasses_found": ("Category:Sunglasses", 2), "sunglasses_lost": ("Category:Sunglasses", 4),
    "wallet_found": ("Category:Wallets", 2), "wallet_lost": ("Category:Wallets", 3),
    "watch_found": ("Category:Wristwatches", 1), "watch_lost": ("Category:Wristwatches", 3),
    "bottle_found": ("Category:Water bottles", 2), "bottle_lost": ("Category:Water bottles", 4),
    "laptop_found": ("Category:Laptops", 0), "laptop_lost": ("Category:Laptops", 2),
    "umbrella_found": ("Category:Folding umbrellas", 1), "umbrella_lost": ("Category:Folding umbrellas", 3),
}
_CATEGORY_CACHE: dict[str, list[str]] = {}


def commons_category_image(category: str, index: int, dest: Path, session: requests.Session) -> bool:
    """Ambil foto nyata dari kategori Wikimedia Commons (tidak memakai search index yang mudah sibuk)."""
    try:
        if category not in _CATEGORY_CACHE:
            time.sleep(0.8)
            params = {
                "action": "query", "generator": "categorymembers", "gcmtitle": category, "gcmtype": "file",
                "gcmlimit": "40", "prop": "imageinfo", "iiprop": "url|mime|size", "iiurlwidth": "800", "format": "json",
            }
            r = session.get("https://commons.wikimedia.org/w/api.php", params=params, timeout=30, headers=UA)
            pages = sorted(r.json().get("query", {}).get("pages", {}).values(), key=lambda p: p.get("title", ""))
            urls = []
            for pg in pages:
                ii = (pg.get("imageinfo") or [{}])[0]
                if ii.get("thumburl") and ii.get("mime") in ("image/jpeg", "image/png", "image/webp") and (ii.get("width") or 0) >= 500:
                    urls.append(ii["thumburl"])
            _CATEGORY_CACHE[category] = urls
        urls = _CATEGORY_CACHE.get(category, [])
        if not urls:
            return False
        for offset in range(min(3, len(urls))):
            url = urls[(index + offset) % len(urls)]
            time.sleep(0.6)
            img = session.get(url, timeout=45, headers=UA)
            if img.status_code == 200 and img.headers.get("Content-Type", "").startswith("image/") and len(img.content) > 5000:
                dest.write_bytes(img.content)
                return True
    except Exception as exc:  # noqa: BLE001
        print(f"  commons kategori '{category}' error: {exc}")
    return False


def fetch_asset(name: str, query: str, index: int, session: requests.Session) -> Path:
    ASSETS.mkdir(exist_ok=True)
    dest = ASSETS / f"{name}.jpg"
    if dest.exists() and dest.stat().st_size > 5000:
        return dest
    if name in COMMONS_CATEGORY:
        category, cat_index = COMMONS_CATEGORY[name]
        if commons_category_image(category, cat_index, dest, session):
            return dest
        print(f"  commons kategori gagal untuk {name}")
    if openverse_image(query, index, dest, session):
        return dest
    if wikimedia_image(query, index, dest, session):
        return dest
    # fallback terakhir: gambar placeholder acak (bukan semantik)
    r = session.get(f"https://picsum.photos/seed/{name}/800/600", timeout=30)
    r.raise_for_status()
    dest.write_bytes(r.content)
    print(f"  fallback picsum untuk {name} (gambar tidak semantik)")
    return dest


# ----------------------------- Data demo ------------------------------------
FOUND_ITEMS = [
    # key, email hk, city code, name, category, desc, color, brand, days_ago, found_location, storage_location, asset(name, query, index)
    ("F_BACKPACK_JKT", "hk.jakarta@marriott-demo.test", "MAR-JKT", "Black canvas backpack", "Bag & Luggage",
     "Black canvas backpack with a padded laptop compartment, front zip pocket and a small charger inside.",
     "Black", "Samsonite", 2, "Lobby Lounge", "Lost & Found Room A-01", ("backpack_found", "black backpack", 1)),
    ("F_BACKPACK_BALI", "hk.bali@marriott-demo.test", "MAR-BALI", "Small black backpack", "Bag & Luggage",
     "Small black nylon backpack for day trips, lightweight, one front pocket, no laptop sleeve.",
     "Black", None, 4, "Pool Deck", "Lost & Found Room B-02", ("backpack_other", "backpack", 3)),
    ("F_CAMERA_BALI", "hk.bali@marriott-demo.test", "MAR-BALI", "Black Nikon DSLR camera", "Electronics",
     "Black Nikon DSLR camera with 18-55mm kit lens, a small scratch on the body and a black neck strap.",
     "Black", "Nikon", 1, "Room 1204", "Safe Deposit Box C-03", ("camera_found", "Nikon DSLR camera", 1)),
    ("F_SUNGLASSES_SIN", "hk.singapore@marriott-demo.test", "MAR-SIN", "Aviator sunglasses", "Eyewear",
     "Black aviator sunglasses with silver metal frame and dark lenses, comes with a soft pouch.",
     "Black", "Ray-Ban", 3, "Marina Bay Lounge", "Lost & Found Room A-07", ("sunglasses_found", "aviator sunglasses", 0)),
    ("F_WALLET_TYO", "hk.tokyo@marriott-demo.test", "MAR-TYO", "Brown leather wallet", "Wallet & Purse",
     "Brown leather bifold wallet with several business cards and a transit card inside.",
     "Brown", "Coach", 2, "Ginza Lobby", "Front Desk Drawer 2", ("wallet_found", "leather wallet", 0)),
    ("F_WATCH_BALI", "hk.bali@marriott-demo.test", "MAR-BALI", "Silver wristwatch", "Jewelry & Watches",
     "Silver analog wristwatch with a brown leather strap and a scratch on the glass.",
     "Silver", "Seiko", 5, "Beach Bar", "Safe Deposit Box C-01", ("watch_found", "wristwatch", 0)),
    ("F_BOTTLE_SYD", "hk.sydney@marriott-demo.test", "MAR-SYD", "Blue stainless steel bottle", "Accessories",
     "Blue stainless steel water bottle with a black flip lid and a small hotel sticker on the side.",
     "Blue", "Hydro Flask", 6, "Harbour Terrace", "Lost & Found Room D-04", ("bottle_found", "water bottle", 0)),
    ("F_UMBRELLA_LON", "hk.london@marriott-demo.test", "MAR-LON", "Black folding umbrella", "Accessories",
     "Black compact folding umbrella with an automatic open button and a wooden handle.",
     "Black", None, 7, "Kensington Entrance", "Concierge Desk", ("umbrella_found", "umbrella", 0)),
    ("F_LAPTOP_JKT", "hk.jakarta@marriott-demo.test", "MAR-JKT", "Black 14-inch laptop", "Electronics",
     "Black 14-inch laptop with stickers on the lid, a USB-C charger and a black sleeve.",
     "Black", "Lenovo", 3, "Business Centre", "Safe Deposit Box S-02", ("laptop_found", "laptop computer", 1)),
]

LOST_REPORTS = [
    # key, guest email, property code, name, category, desc, color, brand, days_ago, lost_location, asset
    ("R_BACKPACK", "guest.ayu@marriott-demo.test", "MAR-BALI", "Tas ransel hitam kanvas", "Bag & Luggage",
     "Tas ransel hitam bahan kanvas, ada laptop dan charger di dalamnya, resleting samping sedikit rusak.",
     "Black", "Samsonite", 3, "Lobby Lounge", ("backpack_lost", "backpack", 0)),
    ("R_CAMERA", "guest.daniel@marriott-demo.test", "MAR-JKT", "Kamera DSLR hitam", "Electronics",
     "Kamera DSLR hitam dengan lensa kit 18-55mm dan tali hitam, ada goresan kecil di body.",
     "Black", "Nikon", 2, "Business Centre", ("camera_lost", "DSLR camera", 2)),
    ("R_SUNGLASSES", "guest.ayu@marriott-demo.test", "MAR-BALI", "Kacamata hitam aviator", "Eyewear",
     "Kacamata hitam aviator frame metal silver, lensa gelap, disimpan dalam pouch kain.",
     "Black", "Ray-Ban", 4, "Beach Bar", ("sunglasses_lost", "sunglasses", 1)),
    ("R_WALLET", "guest.daniel@marriott-demo.test", "MAR-JKT", "Dompet kulit coklat", "Wallet & Purse",
     "Dompet kulit coklat lipat dua, ada beberapa kartu nama dan kartu transportasi di dalamnya.",
     "Brown", "Coach", 3, "Lobby Lounge", ("wallet_lost", "leather wallet", 2)),
    ("R_WATCH", "guest.ayu@marriott-demo.test", "MAR-BALI", "Jam tangan silver", "Jewelry & Watches",
     "Jam tangan analog silver dengan tali kulit coklat, ada goresan halus di kaca.",
     "Silver", "Seiko", 6, "Pool Deck", ("watch_lost", "wristwatch", 2)),
    ("R_BOTTLE", "guest.daniel@marriott-demo.test", "MAR-JKT", "Botol minum biru", "Accessories",
     "Botol minum stainless steel biru dengan tutup flip hitam dan stiker kecil di samping.",
     "Blue", "Hydro Flask", 8, "Fitness Centre", ("bottle_lost", "reusable water bottle", 1)),
    ("R_LAPTOP", "guest.ayu@marriott-demo.test", "MAR-BALI", "Laptop hitam 14 inci", "Electronics",
     "Laptop hitam 14 inci dengan stiker di bagian belakang, charger USB-C dan sleeve hitam.",
     "Black", "Lenovo", 4, "Business Centre", ("laptop_lost", "laptop", 0)),
    ("R_UMBRELLA", "guest.daniel@marriott-demo.test", "MAR-JKT", "Payung hitam lipat", "Accessories",
     "Payung lipat hitam dengan tombol buka otomatis dan gagang kayu.",
     "Black", None, 9, "Main Entrance", ("umbrella_lost", "folding umbrella", 0)),
    ("R_HEADPHONE", "guest.ayu@marriott-demo.test", "MAR-BALI", "Headphone over-ear hitam", "Electronics",
     "Headphone over-ear hitam dengan casing keras dan kabel audio cadangan.", "Black", "Sony", 10, "Room 512", None),
    ("R_POWERBANK", "guest.daniel@marriott-demo.test", "MAR-JKT", "Power bank hitam 20000mAh", "Electronics",
     "Power bank hitam 20000mAh dengan kabel USB-C dan lampu indikator biru.", "Black", "Anker", 12, "Room 908", None),
]


def api_post(path: str, token: str, data=None, files=None) -> dict:
    headers = auth_headers(token)
    if files is not None:
        resp = requests.post(f"{BACKEND_URL}{path}", headers=headers, data=data, files=files, timeout=300)
    else:
        resp = requests.post(f"{BACKEND_URL}{path}", headers=headers, json=data or {}, timeout=300)
    if resp.status_code >= 400:
        raise RuntimeError(f"POST {path} gagal ({resp.status_code}): {resp.text[:400]}")
    return resp.json()


def api_patch(path: str, token: str, payload: dict) -> dict:
    resp = requests.patch(f"{BACKEND_URL}{path}", headers=auth_headers(token), json=payload, timeout=120)
    if resp.status_code >= 400:
        raise RuntimeError(f"PATCH {path} gagal ({resp.status_code}): {resp.text[:400]}")
    return resp.json()


def api_get(path: str, token: str, params: dict | None = None) -> dict:
    resp = requests.get(f"{BACKEND_URL}{path}", headers=auth_headers(token), params=params, timeout=120)
    if resp.status_code >= 400:
        raise RuntimeError(f"GET {path} gagal ({resp.status_code}): {resp.text[:400]}")
    return resp.json()


def main() -> None:
    print("== Menyiapkan properti & akun demo ==")
    with db() as conn:
        prop_ids = ensure_properties(conn)
        ensure_users(conn, prop_ids)
        with conn.cursor() as cur:
            cur.execute("select count(*)::int as n from public.found_items")
            if cur.fetchone()["n"] > 0:
                print("Data found_items sudah ada — seed workflow dilewati (gunakan database bersih untuk seed ulang).")
                return

    print("== Login akun demo ==")
    tokens = {email: login(email) for email, *_ in USERS}
    session = requests.Session()
    print("== Mengunduh foto contoh ==")
    assets: dict[str, Path] = {}
    for key, _hk, _code, _n, _c, _d, _col, _b, _days, _fl, _sl, asset in FOUND_ITEMS:
        name, query, idx = asset
        assets[key] = fetch_asset(name, query, idx, session)
    for key, _g, _code, _n, _c, _d, _col, _b, _days, _loc, asset in LOST_REPORTS:
        if asset:
            name, query, idx = asset
            assets[key] = fetch_asset(name, query, idx, session)

    today = date.today()
    print("== Housekeeping membuat found items ==")
    found_ids: dict[str, str] = {}
    for key, hk_email, code, name, cat, desc, color, brand, days, floc, sloc, _asset in FOUND_ITEMS:
        data = {
            "item_name": name, "category": cat, "description": desc, "found_date": (today - timedelta(days=days)).isoformat(),
            "found_location": floc, "storage_location": sloc,
        }
        if color:
            data["color"] = color
        if brand:
            data["brand"] = brand
        with assets[key].open("rb") as fh:
            files = {"image": (assets[key].name, fh, "image/jpeg")}
            res = api_post("/found-items", tokens[hk_email], data=data, files=files)
        found_ids[key] = res["item"]["id"]
        print(f"  {res['item']['item_code']} {name} @ {code}")

    print("== Guest membuat lost reports + AI matching ==")
    report_ids: dict[str, str] = {}
    report_codes: dict[str, str] = {}
    for key, guest_email, code, name, cat, desc, color, brand, days, loc, asset in LOST_REPORTS:
        data = {
            "item_name": name, "category": cat, "description": desc,
            "lost_date": (today - timedelta(days=days)).isoformat(), "property_id": prop_ids[code], "lost_location": loc,
        }
        if color:
            data["color"] = color
        if brand:
            data["brand"] = brand
        files = None
        fh = None
        if asset and key in assets:
            fh = assets[key].open("rb")
            files = {"image": (assets[key].name, fh, "image/jpeg")}
        try:
            res = api_post("/lost-reports", tokens[guest_email], data=data, files=files)
        finally:
            if fh:
                fh.close()
        rid = res["item"]["id"]
        report_ids[key] = rid
        report_codes[key] = res["item"]["report_code"]
        print(f"  {res['item']['report_code']} {name} ({guest_email})")
        started = time.time()
        try:
            m = api_post(f"/lost-reports/{rid}/matches/run", tokens[guest_email])
            best = m["results"][0] if m["results"] else None
            print(f"     AI: {len(m['results'])} kandidat, terbaik {best['combined_similarity'] if best else '-'}% ({best['match_level'] if best else '-'}) dalam {time.time()-started:.1f}s")
        except Exception as exc:  # noqa: BLE001
            print(f"     AI matching gagal: {exc}")

    print("== Admin meninjau kandidat ==")
    # intended best match for each report
    intended = {
        "R_BACKPACK": "F_BACKPACK_JKT", "R_CAMERA": "F_CAMERA_BALI", "R_SUNGLASSES": "F_SUNGLASSES_SIN",
        "R_WALLET": "F_WALLET_TYO", "R_WATCH": "F_WATCH_BALI", "R_BOTTLE": "F_BOTTLE_SYD",
        "R_LAPTOP": "F_LAPTOP_JKT", "R_UMBRELLA": "F_UMBRELLA_LON",
    }
    code_to_admin = {code: f"admin.{city}@marriott-demo.test" for code, city in [
        ("MAR-BALI", "bali"), ("MAR-JKT", "jakarta"), ("MAR-SIN", "singapore"),
        ("MAR-TYO", "tokyo"), ("MAR-SYD", "sydney"), ("MAR-LON", "london"),
    ]}
    item_code_to_key = {key: key for key in FOUND_ITEMS}
    # map found item id -> (key, property_code)
    found_prop = {key: code for key, _hk, code, *_ in FOUND_ITEMS}
    approved_match_ids: dict[str, str] = {}
    lost_prop = {key: code for key, _g, code, *_ in LOST_REPORTS}
    for rkey, fkey in intended.items():
        rid = report_ids[rkey]
        matches = api_get(f"/lost-reports/{rid}/matches", tokens["manager@marriott-demo.test"])["items"]
        # Admin properti laporan hilang berwenang meninjau SEMUA kandidat laporan tsb.
        admin_email = code_to_admin[lost_prop[rkey]]
        for m in matches:
            decision = "approved" if m["found_item_id"] == found_ids[fkey] else "rejected"
            try:
                api_patch(f"/matches/{m['id']}/review", tokens[admin_email], {"review_status": decision})
            except Exception as exc:  # noqa: BLE001
                print(f"     review {m['item_code']} gagal: {exc}")
            if decision == "approved":
                approved_match_ids[rkey] = m["id"]
        print(f"  {rkey}: approved kandidat {fkey} oleh {admin_email}")

    print("== Klaim & pengembalian ==")
    def claim_and_review(rkey: str, fkey: str, guest_email: str, decision: str, notes: str, method: str = "pickup") -> str | None:
        rid, fid = report_ids[rkey], found_ids[fkey]
        try:
            res = api_post("/claims", tokens[guest_email], {"lost_report_id": rid, "found_item_id": fid, "verification_details": {
                "R_BACKPACK": "Tas berisi laptop Lenovo 14 inci, charger hitam, dan ada stiker band di saku depan. Resleting samping kanan rusak.",
                "R_CAMERA": "Body Nikon D5600, lensa kit 18-55mm, ada goresan di sudut kanan bawah dan tali hitam bertuliskan Nikon.",
                "R_SUNGLASSES": "Frame metal silver, lensa hitam polarized, ada goresan kecil di tangkai kiri dan pouch kain abu-abu.",
                "R_WALLET": "Dompet coklat dengan kartu nama atas nama Daniel Tan dan kartu transportasi Jakarta.",
                "R_BOTTLE": "Botol biru 32 oz, stiker hotel di sisi kanan, tutup flip hitam ada bekas lem.",
            }[rkey]})
        except Exception as exc:  # noqa: BLE001
            print(f"     klaim {rkey} gagal: {exc}")
            return None
        claim_id = res["item"]["id"]
        admin_email = code_to_admin[found_prop[fkey]]
        payload = {"decision": decision, "review_notes": notes}
        if decision == "approved":
            payload["return_method"] = method
        try:
            detail = api_patch(f"/claims/{claim_id}/review", tokens[admin_email], payload)
            print(f"  {rkey}: klaim {decision} oleh {admin_email}")
            return detail["item"].get("return_id") or (detail["item"].get("return_record") or {}).get("id")
        except Exception as exc:  # noqa: BLE001
            print(f"     review klaim {rkey} gagal: {exc}")
            return None

    # R_BACKPACK: full lifecycle until closed (shipping)
    ret = claim_and_review("R_BACKPACK", "F_BACKPACK_JKT", "guest.ayu@marriott-demo.test", "approved", "Identifikasi sesuai dengan isi tas yang ditemukan.", "shipping")
    if ret:
        admin = tokens["admin.jakarta@marriott-demo.test"]
        for status, extra in [
            ("preparing_for_return", {"notes": "Barang sedang dikemas dan dicek ulang oleh tim Lost & Found."}),
            ("shipped", {"tracking_number": "JNE-0099887766", "notes": "Dikirim ke alamat tamu di Bali melalui JNE."}),
            ("returned_to_guest", {"notes": "Paket diterima tamu dan dikonfirmasi melalui telepon."}),
            ("closed", {"notes": "Kasus selesai."}),
        ]:
            try:
                api_patch(f"/returns/{ret}", admin, {"return_status": status, **extra})
            except Exception as exc:  # noqa: BLE001
                print(f"     return {status} gagal: {exc}")

    # R_CAMERA: approved pickup, ready for collection (not yet returned)
    ret = claim_and_review("R_CAMERA", "F_CAMERA_BALI", "guest.daniel@marriott-demo.test", "approved", "Goresan dan tipe lensa sesuai dengan barang temuan.", "pickup")
    if ret:
        admin = tokens["admin.bali@marriott-demo.test"]
        try:
            api_patch(f"/returns/{ret}", admin, {"return_status": "preparing_for_return", "notes": "Barang diambil dari safe deposit dan disiapkan di front desk."})
            api_patch(f"/returns/{ret}", admin, {"return_status": "ready_for_collection", "notes": "Siap diambil di Front Desk Bali Nusa Dua."})
        except Exception as exc:  # noqa: BLE001
            print(f"     return kamera gagal: {exc}")

    # R_SUNGLASSES: approved shipping, preparing for return
    ret = claim_and_review("R_SUNGLASSES", "F_SUNGLASSES_SIN", "guest.ayu@marriott-demo.test", "approved", "Ciri lensa dan pouch sesuai.", "shipping")
    if ret:
        try:
            api_patch(f"/returns/{ret}", tokens["admin.singapore@marriott-demo.test"], {"return_status": "preparing_for_return", "notes": "Menunggu jadwal kurir internasional."})
        except Exception as exc:  # noqa: BLE001
            print(f"     return kacamata gagal: {exc}")

    # R_WALLET: claim rejected
    claim_and_review("R_WALLET", "F_WALLET_TYO", "guest.daniel@marriott-demo.test", "rejected", "Detail isi dompet tidak sesuai dengan barang yang ditemukan (tidak ada kartu transportasi Jakarta).")

    # R_BOTTLE: approved pickup, returned to guest (not yet closed)
    ret = claim_and_review("R_BOTTLE", "F_BOTTLE_SYD", "guest.daniel@marriott-demo.test", "approved", "Stiker hotel dan warna sesuai.", "pickup")
    if ret:
        admin = tokens["admin.sydney@marriott-demo.test"]
        try:
            api_patch(f"/returns/{ret}", admin, {"return_status": "preparing_for_return"})
            api_patch(f"/returns/{ret}", admin, {"return_status": "ready_for_collection", "notes": "Siap diambil di Concierge Sydney Harbour."})
            api_patch(f"/returns/{ret}", admin, {"return_status": "returned_to_guest", "notes": "Diterima langsung oleh tamu di concierge."})
        except Exception as exc:  # noqa: BLE001
            print(f"     return botol gagal: {exc}")

    # R_WATCH, R_LAPTOP, R_UMBRELLA: approved matches, no claim yet
    for rkey in ("R_WATCH", "R_LAPTOP", "R_UMBRELLA"):
        print(f"  {rkey}: kandidat disetujui, menunggu klaim tamu")

    print("== Backdate sebagian data untuk tren 6 bulan ==")
    with db() as conn:
        with conn.cursor() as cur:
            # (report key, found key, months ago)
            plan = [
                ("R_HEADPHONE", None, 4), ("R_POWERBANK", None, 3), ("R_UMBRELLA", "F_UMBRELLA_LON", 2),
                ("R_BOTTLE", "F_BOTTLE_SYD", 1), ("R_SUNGLASSES", "F_SUNGLASSES_SIN", 1),
            ]
            for rkey, fkey, months in plan:
                rid = report_ids[rkey]
                cur.execute(
                    """update public.lost_reports set created_at = created_at - (%s || ' months')::interval,
                           updated_at = updated_at - (%s || ' months')::interval, lost_date = lost_date - (%s || ' months')::interval
                       where id = %s""", (months, months, months, rid))
                cur.execute(
                    "update public.match_results set created_at = created_at - (%s || ' months')::interval where lost_report_id = %s and review_status = 'pending'",
                    (months, rid))
                cur.execute(
                    """update public.notifications set created_at = created_at - (%s || ' months')::interval
                       where related_report_id = %s and notification_type in ('lost_report_submitted','potential_match')""", (months, rid))
                if fkey:
                    fid = found_ids[fkey]
                    cur.execute(
                        """update public.found_items set created_at = created_at - (%s || ' months')::interval,
                               updated_at = updated_at - (%s || ' months')::interval, found_date = found_date - (%s || ' months')::interval
                           where id = %s""", (months, months, months, fid))
                    cur.execute(
                        "update public.match_results set created_at = created_at - (%s || ' months')::interval where lost_report_id = %s", (months, rid))
                    cur.execute("update public.claims set created_at = created_at - (%s || ' months')::interval, reviewed_at = reviewed_at - (%s || ' months')::interval, updated_at = updated_at - (%s || ' months')::interval where lost_report_id = %s", (months, months, months, rid))
                    cur.execute(
                        """update public.return_records rr set created_at = rr.created_at - (%s || ' months')::interval,
                               updated_at = rr.updated_at - (%s || ' months')::interval
                           where rr.claim_id in (select id from public.claims where lost_report_id = %s)""", (months, months, rid))
                    cur.execute(
                        """update public.notifications set created_at = created_at - (%s || ' months')::interval
                           where related_report_id = %s and created_at > now() - (%s || ' months')::interval""", (months, rid, months))
        conn.commit()

    # Ringkasan untuk dokumentasi
    summary = {
        "password_semua_akun_demo": PASSWORD,
        "users": [{"email": e, "full_name": n, "role": r, "property": p} for e, n, r, p, _ in USERS],
        "properties": [{"code": c, "name": n, "country": co, "city": ci} for c, n, co, ci, *_ in PROPERTIES],
        "reports": {k: {"id": report_ids[k], "code": report_codes[k]} for k in report_ids},
        "found_items": found_ids,
        "ground_truth": intended,
    }
    (ROOT / "docs" / "seed_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\nSeed selesai. Ringkasan disimpan di docs/seed_summary.json")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print("SEED ERROR:", exc)
        sys.exit(1)
