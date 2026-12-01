"""Routes for the entry and exit criteria list: create, list, edit and remove."""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from sanskar_dojo_api.app import create_app

KOLKATA = ZoneInfo("Asia/Kolkata")
BASE = "/api/v1/profiles/praveen/criteria"
WEAPON = "Weapon candle closed above the 5 EMA"


class Clock:
    def __init__(self, day: str) -> None:
        self.now = datetime.fromisoformat(f"{day}T09:00:00").replace(tzinfo=KOLKATA)

    def __call__(self) -> datetime:
        return self.now


@pytest.fixture
def app(tmp_path):
    return create_app(tmp_path / "criteria.sqlite3", clock=Clock("2026-12-01"))


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


def add(client, kind, text):
    response = client.post(BASE, json={"kind": kind, "text": text})
    assert response.status_code == 201, response.text
    return response.json()


def test_create_returns_the_stored_criterion(client):
    body = add(client, "entry", WEAPON)
    assert body["kind"] == "entry"
    assert body["text"] == WEAPON
    assert isinstance(body["id"], int)
    assert body["created_at"] == "2026-12-01T09:00:00+05:30"


def test_surrounding_and_repeated_spaces_are_tidied(client):
    assert add(client, "exit", "  Trail the stop   under each  swing low ")["text"] == "Trail the stop under each swing low"


@pytest.mark.parametrize("text", ["", "   "])
def test_blank_text_is_rejected(client, text):
    assert client.post(BASE, json={"kind": "entry", "text": text}).status_code == 422


def test_text_longer_than_500_characters_is_rejected(client):
    assert client.post(BASE, json={"kind": "exit", "text": "x" * 501}).status_code == 422


@pytest.mark.parametrize("kind", ["", "both", "Entry"])
def test_kind_must_be_entry_or_exit(client, kind):
    assert client.post(BASE, json={"kind": kind, "text": "Anything"}).status_code == 422


def test_list_is_grouped_by_kind_then_sorted_by_text(client):
    add(client, "exit", "Book half at target 1")
    add(client, "entry", "Support hold")
    add(client, "entry", "Bullish RD on daily")
    listed = [(row["kind"], row["text"]) for row in client.get(BASE).json()["criteria"]]
    assert listed == [
        ("entry", "Bullish RD on daily"),
        ("entry", "Support hold"),
        ("exit", "Book half at target 1"),
    ]


def test_the_same_text_is_refused_within_a_kind_whatever_its_case(client):
    add(client, "entry", WEAPON)
    response = client.post(BASE, json={"kind": "entry", "text": WEAPON.lower()})
    assert response.status_code == 409
    assert response.json() == {"detail": "That entry criterion is already in the list."}


def test_the_same_text_may_exist_once_per_kind(client):
    add(client, "entry", "Hold the 20 EMA")
    response = client.post(BASE, json={"kind": "exit", "text": "Hold the 20 EMA"})
    assert response.status_code == 201


def test_edit_changes_the_text_and_kind(client):
    created = add(client, "entry", WEAPON)
    response = client.put(f"{BASE}/{created['id']}", json={"kind": "exit", "text": "Exit on a close below the 5 EMA"})
    assert response.status_code == 200
    assert response.json()["kind"] == "exit"
    assert response.json()["text"] == "Exit on a close below the 5 EMA"


def test_editing_a_criterion_keeps_its_own_text(client):
    created = add(client, "entry", WEAPON)
    response = client.put(f"{BASE}/{created['id']}", json={"kind": "entry", "text": WEAPON.lower()})
    assert response.status_code == 200


def test_edit_cannot_take_another_criterions_text_in_the_same_kind(client):
    add(client, "entry", WEAPON)
    other = add(client, "entry", "Support hold")
    response = client.put(f"{BASE}/{other['id']}", json={"kind": "entry", "text": WEAPON.upper()})
    assert response.status_code == 409


def test_remove_deletes_the_criterion(client):
    created = add(client, "entry", WEAPON)
    assert client.delete(f"{BASE}/{created['id']}").json() == {"deleted": created["id"]}
    assert client.get(BASE).json()["criteria"] == []


def test_unknown_criterion_ids_are_not_found(client):
    assert client.put(f"{BASE}/999", json={"kind": "entry", "text": "Anything"}).status_code == 404
    response = client.delete(f"{BASE}/999")
    assert response.status_code == 404
    assert response.json() == {"detail": "No criterion with id 999"}


def test_an_unknown_profile_is_not_found(client):
    assert client.get("/api/v1/profiles/nobody/criteria").status_code == 404


def test_the_same_text_can_exist_in_another_profile(app, client):
    conn = app.state.conn
    conn.execute("INSERT INTO profiles (slug, display_name, created_at) VALUES ('asha', 'Asha', '2026-11-01')")
    add(client, "entry", WEAPON)
    other_id = conn.execute("SELECT id FROM profiles WHERE slug = 'asha'").fetchone()[0]
    conn.execute(
        "INSERT INTO criteria (profile_id, kind, text, created_at, updated_at) "
        "VALUES (?, 'entry', ?, '2026-12-01', '2026-12-01')",
        (other_id, WEAPON),
    )
    conn.commit()
    assert [row["text"] for row in client.get(BASE).json()["criteria"]] == [WEAPON]
