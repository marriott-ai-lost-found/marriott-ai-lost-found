"""Unduh & optimasi foto stok untuk landing/auth/hero ke frontend/public/images/.

Sumber: Unsplash CDN (lisensi Unsplash; penggunaan demo akademik).
Gambar di-resize (hero 1400px, kota 1000px) dan dikompres agar website tetap ringan.
Jalankan: python frontend/scripts/fetch_images.py [--force]
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend" / "public" / "images"

# nama file -> (Unsplash photo id, lebar maksimum, kualitas JPEG)
UNSPLASH: dict[str, tuple[str, int, int]] = {
    "hero-resort.jpg": ("photo-1520250497591-112f2f40a3f4", 1400, 72),       # tropical resort pool
    "hero-lobby.jpg": ("photo-1566073771259-6a8506099945", 1400, 72),        # resort villa pool & loungers
    "hero-hotel-night.jpg": ("photo-1542314831-068cd1dbfeeb", 1400, 72),     # hotel exterior & pool at dusk
    "hero-suite.jpg": ("photo-1590490360182-c33d57733427", 1400, 72),        # hotel suite
    "city-bali.jpg": ("photo-1518548419970-58e3b4079ab2", 1000, 70),         # Bali Tanah Lot
    "city-jakarta.jpg": ("photo-1555899434-94d1368aa7af", 1000, 70),         # Jakarta skyline
    "city-singapore.jpg": ("photo-1525625293386-3f8f99389edd", 1000, 70),    # Singapore Marina Bay
    "city-tokyo.jpg": ("photo-1540959733332-eab4deabeeaf", 1000, 70),        # Tokyo street
    "city-sydney.jpg": ("photo-1506973035872-a4ec16b8e8d9", 1000, 70),       # Sydney Opera House
    "city-london.jpg": ("photo-1513635269975-59663e0ac1ad", 1000, 70),       # London Tower Bridge
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    force = "--force" in sys.argv
    for name, (pid, max_w, quality) in UNSPLASH.items():
        dest = OUT / name
        if dest.exists() and dest.stat().st_size > 15000 and not force:
            print(f"skip  {name}")
            continue
        url = f"https://images.unsplash.com/{pid}?auto=format&fit=crop&w=1800&q=85"
        try:
            r = requests.get(url, timeout=60, headers={"User-Agent": "Mozilla/5.0"})
            if r.status_code != 200 or not r.headers.get("Content-Type", "").startswith("image/"):
                print(f"FAIL  {name}: HTTP {r.status_code}")
                continue
            im = Image.open(io.BytesIO(r.content)).convert("RGB")
            if im.width > max_w:
                im = im.resize((max_w, int(im.height * max_w / im.width)), Image.LANCZOS)
            im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
            print(f"ok    {name} ({dest.stat().st_size // 1024} KB)")
        except (requests.RequestException, OSError) as exc:
            print(f"ERR   {name}: {exc}")


if __name__ == "__main__":
    main()
