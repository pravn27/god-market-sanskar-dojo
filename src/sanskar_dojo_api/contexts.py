"""The context list a profile picks from in the backtest log.

A backtest log keeps the context text as it was used, so removing an item from
the list never changes a past log. Removal is therefore a plain delete.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime
from typing import Any

from .models import ContextFields


class ContextNotFound(Exception):
    def __init__(self, context_id: int) -> None:
        super().__init__(context_id)


class ContextExists(Exception):
    """Raised when the same text is already in the list, ignoring case."""


_SELECT = "SELECT id, text, created_at, updated_at FROM contexts WHERE profile_id = ?"


def to_public(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    return dict(row)


def list_contexts(conn: sqlite3.Connection, profile_id: int) -> list[dict[str, Any]]:
    rows = conn.execute(f"{_SELECT} ORDER BY text COLLATE NOCASE", (profile_id,)).fetchall()
    return [to_public(row) for row in rows]


def get_context(conn: sqlite3.Connection, profile_id: int, context_id: int) -> dict[str, Any]:
    row = conn.execute(f"{_SELECT} AND id = ?", (profile_id, context_id)).fetchone()
    if row is None:
        raise ContextNotFound(context_id)
    return to_public(row)


def create(conn: sqlite3.Connection, profile_id: int, body: ContextFields, moment: datetime) -> dict[str, Any]:
    stamp = moment.isoformat(timespec="seconds")
    try:
        cursor = conn.execute(
            "INSERT INTO contexts (profile_id, text, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (profile_id, body.text, stamp, stamp),
        )
    except sqlite3.IntegrityError as exc:
        raise ContextExists() from exc
    return get_context(conn, profile_id, cursor.lastrowid)


def update(
    conn: sqlite3.Connection, profile_id: int, context_id: int, body: ContextFields, moment: datetime
) -> dict[str, Any]:
    get_context(conn, profile_id, context_id)  # raises ContextNotFound
    try:
        conn.execute(
            "UPDATE contexts SET text = ?, updated_at = ? WHERE id = ? AND profile_id = ?",
            (body.text, moment.isoformat(timespec="seconds"), context_id, profile_id),
        )
    except sqlite3.IntegrityError as exc:
        raise ContextExists() from exc
    return get_context(conn, profile_id, context_id)


def delete(conn: sqlite3.Connection, profile_id: int, context_id: int) -> dict[str, Any]:
    get_context(conn, profile_id, context_id)  # raises ContextNotFound
    conn.execute("DELETE FROM contexts WHERE id = ? AND profile_id = ?", (context_id, profile_id))
    return {"deleted": context_id}
