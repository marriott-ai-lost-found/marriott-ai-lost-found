"""Jalankan file migrasi SQL ke Supabase (database owner: postgres)."""
import sys
from pathlib import Path

import psycopg

ROOT = Path(__file__).resolve().parents[1]
env = {}
for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()

files = sys.argv[1:]
if not files:
    files = sorted(str(p) for p in (Path(__file__).parent / "migrations").glob("*.sql"))
with psycopg.connect(env["DATABASE_URL"], connect_timeout=25, autocommit=False) as conn:
    for f in files:
        sql = Path(f).read_text(encoding="utf-8")
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()
        print("applied:", Path(f).name)
