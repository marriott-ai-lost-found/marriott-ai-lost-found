"""Koneksi PostgreSQL (Supabase pooler) memakai psycopg connection pool."""
from __future__ import annotations

import uuid
from contextlib import contextmanager
from datetime import date, datetime, time
from decimal import Decimal
from typing import Any, Iterator

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import Config

_pool: ConnectionPool | None = None


def init_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        if not Config.DATABASE_URL:
            raise RuntimeError("DATABASE_URL belum diisi di .env")
        _pool = ConnectionPool(
            Config.DATABASE_URL,
            min_size=1,
            max_size=12,
            timeout=20,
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


def jsonable(value: Any) -> Any:
    """Konversi tipe PostgreSQL (UUID, date, Decimal, dll.) ke JSON-friendly."""
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, (date, time)):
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
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return rows(cur.fetchall())


def fetch_one(sql: str, params: Any = None) -> dict | None:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return row(cur.fetchone())


def execute(sql: str, params: Any = None) -> None:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
