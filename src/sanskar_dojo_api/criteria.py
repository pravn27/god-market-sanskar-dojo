"""The entry and exit criteria a profile picks from in the backtest log.

A backtest log keeps the criterion text as it was used, so removing a criterion
from the list never changes a past log. Removal is therefore a plain delete.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime
from typing import Any

from .models import CriterionFields


class CriterionNotFound(Exception):
    def __init__(self, criterion_id: int) -> None:
        super().__init__(criterion_id)


class CriterionExists(Exception):
    def __init__(self, kind: str) -> None:
        super().__init__(kind)
        self.kind = kind


_SELECT = "SELECT id, kind, text, created_at, updated_at FROM criteria WHERE profile_id = ?"


def to_public(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    return dict(row)


def list_criteria(conn: sqlite3.Connection, profile_id: int) -> list[dict[str, Any]]:
    rows = conn.execute(f"{_SELECT} ORDER BY kind, text COLLATE NOCASE", (profile_id,)).fetchall()
    return [to_public(row) for row in rows]


def get_criterion(conn: sqlite3.Connection, profile_id: int, criterion_id: int) -> dict[str, Any]:
    row = conn.execute(f"{_SELECT} AND id = ?", (profile_id, criterion_id)).fetchone()
    if row is None:
        raise CriterionNotFound(criterion_id)
    return to_public(row)


def create(conn: sqlite3.Connection, profile_id: int, body: CriterionFields, moment: datetime) -> dict[str, Any]:
    stamp = moment.isoformat(timespec="seconds")
    try:
        cursor = conn.execute(
            "INSERT INTO criteria (profile_id, kind, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (profile_id, body.kind, body.text, stamp, stamp),
        )
    except sqlite3.IntegrityError as exc:
        raise CriterionExists(body.kind) from exc
    return get_criterion(conn, profile_id, cursor.lastrowid)


def update(
    conn: sqlite3.Connection, profile_id: int, criterion_id: int, body: CriterionFields, moment: datetime
) -> dict[str, Any]:
    get_criterion(conn, profile_id, criterion_id)  # raises CriterionNotFound
    try:
        conn.execute(
            "UPDATE criteria SET kind = ?, text = ?, updated_at = ? WHERE id = ? AND profile_id = ?",
            (body.kind, body.text, moment.isoformat(timespec="seconds"), criterion_id, profile_id),
        )
    except sqlite3.IntegrityError as exc:
        raise CriterionExists(body.kind) from exc
    return get_criterion(conn, profile_id, criterion_id)


def delete(conn: sqlite3.Connection, profile_id: int, criterion_id: int) -> dict[str, Any]:
    get_criterion(conn, profile_id, criterion_id)  # raises CriterionNotFound
    conn.execute("DELETE FROM criteria WHERE id = ? AND profile_id = ?", (criterion_id, profile_id))
    return {"deleted": criterion_id}
