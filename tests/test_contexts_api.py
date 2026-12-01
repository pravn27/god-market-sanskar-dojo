"""Routes for the context list: create, list, edit and remove."""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from sanskar_dojo_api.app import create_app

KOLKATA = ZoneInfo("Asia/Kolkata")
BASE = "/api/v1/profiles/praveen/contexts"
MAJOR = "Major Events"


class Clock:
    def __init__(self, day: str) -> None:
        self.now = datetime.fromisoformat(f"{day}T09:00:00").replace(tzinfo=KOLKATA)

    def __call__(self) -> datetime:
        return self.now


@pytest.fixture
def app(tmp_path):
    return create_app(tmp_path / "contexts.sqlite3", clock=Clock("2026-12-01"))


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


def add(client, text):
    response = client.post(BASE, json={"text": text})
    assert response.status_code == 201, response.text
    return response.json()


def test_create_returns_the_stored_item(client):
    body = add(client, MAJOR)
    assert body["text"] == MAJOR
    assert isinstance(body["id"], int)
    assert body["created_at"] == "2026-12-01T09:00:00+05:30"


def test_surrounding_and_repeated_spaces_are_tidied(client):
    assert add(client, "  Major   Support TL  ")["text"] == "Major Support TL"


@pytest.mark.parametrize("text", ["", "   "])
def test_blank_text_is_rejected(client, text):
    assert client.post(BASE, json={"text": text}).status_code == 422


def test_text_longer_than_500_characters_is_rejected(client):
    assert client.post(BASE, json={"text": "x" * 501}).status_code == 422


def test_list_is_sorted_by_text(client):
    add(client, "Major Events")
    add(client, "Convergence Support TL")
    add(client, "After Major Support TL")
    listed = [row["text"] for row in client.get(BASE).json()["contexts"]]
    assert listed == ["After Major Support TL", "Convergence Support TL", "Major Events"]


def test_the_same_text_is_refused_whatever_its_case(client):
    add(client, MAJOR)
    response = client.post(BASE, json={"text": MAJOR.upper()})
    assert response.status_code == 409
    assert response.json() == {"detail": "That context is already in the list."}


def test_edit_changes_the_text(client):
    created = add(client, MAJOR)
    response = client.put(f"{BASE}/{created['id']}", json={"text": "Major Resistance TL"})
    assert response.status_code == 200
    assert response.json()["text"] == "Major Resistance TL"


def test_editing_an_item_keeps_its_own_text(client):
    created = add(client, MAJOR)
    response = client.put(f"{BASE}/{created['id']}", json={"text": MAJOR.lower()})
    assert response.status_code == 200


def test_edit_cannot_take_another_items_text(client):
    add(client, MAJOR)
    other = add(client, "Convergence Support TL")
    response = client.put(f"{BASE}/{other['id']}", json={"text": MAJOR.upper()})
    assert response.status_code == 409


def test_remove_deletes_the_item(client):
    created = add(client, MAJOR)
    assert client.delete(f"{BASE}/{created['id']}").json() == {"deleted": created["id"]}
    assert client.get(BASE).json()["contexts"] == []


def test_unknown_ids_are_not_found(client):
    assert client.put(f"{BASE}/999", json={"text": "Anything"}).status_code == 404
    response = client.delete(f"{BASE}/999")
    assert response.status_code == 404
    assert response.json() == {"detail": "No context with id 999"}


def test_an_unknown_profile_is_not_found(client):
    assert client.get("/api/v1/profiles/nobody/contexts").status_code == 404
