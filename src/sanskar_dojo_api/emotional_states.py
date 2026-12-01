"""The emotional state list a profile picks from in the backtest log.

Each item belongs to one phase of the trade: before, during or after. A backtest log keeps
the text as it was used, so removing an item from the list never changes a past log.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime
from typing import Any

from .models import EmotionalStateFields


class EmotionalStateNotFound(Exception):
    def __init__(self, item_id: int) -> None:
        super().__init__(item_id)


class EmotionalStateExists(Exception):
    """Raised when the same text is already in that phase, ignoring case."""

    def __init__(self, phase: str) -> None:
        super().__init__(phase)
        self.phase = phase


_SELECT = "SELECT id, phase, text, created_at, updated_at FROM emotional_states WHERE profile_id = ?"


def to_public(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    return dict(row)


def list_emotional_states(conn: sqlite3.Connection, profile_id: int) -> list[dict[str, Any]]:
    rows = conn.execute(
        f"{_SELECT} ORDER BY CASE phase WHEN 'before' THEN 0 WHEN 'during' THEN 1 ELSE 2 END, text COLLATE NOCASE",
        (profile_id,),
    ).fetchall()
    return [to_public(row) for row in rows]


def get_emotional_state(conn: sqlite3.Connection, profile_id: int, item_id: int) -> dict[str, Any]:
    row = conn.execute(f"{_SELECT} AND id = ?", (profile_id, item_id)).fetchone()
    if row is None:
        raise EmotionalStateNotFound(item_id)
    return to_public(row)


def create(
    conn: sqlite3.Connection, profile_id: int, body: EmotionalStateFields, moment: datetime
) -> dict[str, Any]:
    stamp = moment.isoformat(timespec="seconds")
    try:
        cursor = conn.execute(
            "INSERT INTO emotional_states (profile_id, phase, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (profile_id, body.phase, body.text, stamp, stamp),
        )
    except sqlite3.IntegrityError as exc:
        raise EmotionalStateExists(body.phase) from exc
    return get_emotional_state(conn, profile_id, cursor.lastrowid)


def update(
    conn: sqlite3.Connection,
    profile_id: int,
    item_id: int,
    body: EmotionalStateFields,
    moment: datetime,
) -> dict[str, Any]:
    get_emotional_state(conn, profile_id, item_id)  # raises EmotionalStateNotFound
    try:
        conn.execute(
            "UPDATE emotional_states SET phase = ?, text = ?, updated_at = ? WHERE id = ? AND profile_id = ?",
            (body.phase, body.text, moment.isoformat(timespec="seconds"), item_id, profile_id),
        )
    except sqlite3.IntegrityError as exc:
        raise EmotionalStateExists(body.phase) from exc
    return get_emotional_state(conn, profile_id, item_id)


def delete(conn: sqlite3.Connection, profile_id: int, item_id: int) -> dict[str, Any]:
    get_emotional_state(conn, profile_id, item_id)  # raises EmotionalStateNotFound
    conn.execute("DELETE FROM emotional_states WHERE id = ? AND profile_id = ?", (item_id, profile_id))
    return {"deleted": item_id}
