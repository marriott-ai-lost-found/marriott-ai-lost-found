"""Koneksi PostgreSQL (Supabase pooler) memakai psycopg connection pool.

Catatan ketahanan: pooler Supabase dapat menutup koneksi yang terlalu lama idle.
Karena itu pool memakai `max_idle`/`max_lifetime` agar koneksi basi dibuang sebelum
dipakai, dan helper baca (`fetch_all`, `fetch_one`, `execute`) mencoba ulang satu kali
bila terjadi OperationalError (mis. "server closed the connection unexpectedly").
"""
from __future__ import annotations

import time
import uuid
from contextlib import contextmanager
from datetime import date, datetime, time as dt_time
from decimal import Decimal
from typing import Any, Callable, Iterator, TypeVar

import psycopg
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import Config

T = TypeVar("T")
_pool: ConnectionPool | None = None


def init_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        if not Config.DATABASE_URL:
            raise RuntimeError("DATABASE_URL belum diisi di .env")
        _pool = ConnectionPool(
            Config.DATABASE_URL,
            min_size=0,
            max_size=12,
            timeout=25,
            max_idle=90,       # detik; buang koneksi yang idle (pooler Supabase menutup koneksi idle)
            max_lifetime=900,  # detik; daur ulang koneksi berkala
            kwargs={"row_factory": dict_row, "connect_timeout": 20},
            open=True,
        )
    return _pool


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_conn() -> Iterator[Any]:
    pool = init_pool()
    with pool.connection() as conn:
        yield conn


def _with_retry(fn: Callable[[], T]) -> T:
    """Coba ulang sekali untuk kegagalan koneksi sesaat (khusus operasi yang aman diulang)."""
    for attempt in (1, 2):
        try:
            return fn()
        except psycopg.OperationalError:
            if attempt == 2:
                raise
            time.sleep(0.4)
    raise RuntimeError("unreachable")


def jsonable(value: Any) -> Any:
    """Konversi tipe PostgreSQL (UUID, date, Decimal, dll.) ke JSON-friendly."""
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, (date, dt_time)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, dict):
        return {k: jsonable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [jsonable(v) for v in value]
    return value


def rows(rows_: list[dict]) -> list[dict]:
    return [jsonable(dict(r)) for r in rows_]


def row(row_: dict | None) -> dict | None:
    return jsonable(dict(row_)) if row_ is not None else None


def fetch_all(sql: str, params: Any = None) -> list[dict]:
    def run() -> list[dict]:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return rows(cur.fetchall())

    return _with_retry(run)


def fetch_one(sql: str, params: Any = None) -> dict | None:
    def run() -> dict | None:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return row(cur.fetchone())

    return _with_retry(run)


def execute(sql: str, params: Any = None) -> None:
    def run() -> None:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)

    _with_retry(run)
