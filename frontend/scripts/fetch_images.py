"""Unduh foto stok untuk landing/auth/hero ke frontend/public/images/.

Sumber utama: Unsplash CDN (lisensi Unsplash; penggunaan demo akademik).
Jalankan: python frontend/scripts/fetch_images.py [--force]
"""
from __future__ import annotations

import sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend" / "public" / "images"

# nama file -> Unsplash photo id
UNSPLASH: dict[str, str] = {
    "hero-resort.jpg": "photo-1520250497591-112f2f40a3f4",      # tropical resort pool
    "hero-lobby.jpg": "photo-1566073771259-6a8506099945",       # resort villa pool & loungers
    "hero-hotel-night.jpg": "photo-1542314831-068cd1dbfeeb",    # hotel exterior & pool at dusk
    "hero-suite.jpg": "photo-1590490360182-c33d57733427",       # hotel suite
    "hero-dining.jpg": "photo-1414235077428-338989a2e8c0",      # fine dining
    "hero-spa.jpg": "photo-1540555700478-4be289fbecef",         # spa amenities
    "city-bali.jpg": "photo-1518548419970-58e3b4079ab2",        # Bali Tanah Lot
    "city-jakarta.jpg": "photo-1555899434-94d1368aa7af",        # Jakarta skyline
    "city-singapore.jpg": "photo-1525625293386-3f8f99389edd",   # Singapore Marina Bay
    "city-tokyo.jpg": "photo-1540959733332-eab4deabeeaf",       # Tokyo street
    "city-sydney.jpg": "photo-1506973035872-a4ec16b8e8d9",      # Sydney Opera House
    "city-london.jpg": "photo-1513635269975-59663e0ac1ad",      # London Tower Bridge
    "city-newyork.jpg": "photo-1496442226666-8d4d0e62e6e9",     # New York
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    force = "--force" in sys.argv
    for name, pid in UNSPLASH.items():
        dest = OUT / name
        if dest.exists() and dest.stat().st_size > 20000 and not force:
            print(f"skip  {name}")
            continue
        url = f"https://images.unsplash.com/{pid}?auto=format&fit=crop&w=1600&q=80"
        try:
            r = requests.get(url, timeout=60, headers={"User-Agent": "Mozilla/5.0"})
            if r.status_code == 200 and r.headers.get("Content-Type", "").startswith("image/"):
                dest.write_bytes(r.content)
                print(f"ok    {name} ({len(r.content) // 1024} KB)")
            else:
                print(f"FAIL  {name}: HTTP {r.status_code}")
        except requests.RequestException as exc:
            print(f"ERR   {name}: {exc}")


if __name__ == "__main__":
    main()
