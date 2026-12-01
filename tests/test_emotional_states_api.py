"""Routes for the emotional state list: create, list, edit and remove, filed under before, during or after the trade."""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from sanskar_dojo_api.app import create_app

KOLKATA = ZoneInfo("Asia/Kolkata")
BASE = "/api/v1/profiles/praveen/emotional-states"
FOMO = {"phase": "during", "text": "FOMO"}


class Clock:
    def __init__(self, day: str) -> None:
        self.now = datetime.fromisoformat(f"{day}T09:00:00").replace(tzinfo=KOLKATA)

    def __call__(self) -> datetime:
        return self.now


@pytest.fixture
def app(tmp_path):
    return create_app(tmp_path / "emotions.sqlite3", clock=Clock("2026-12-01"))


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


def add(client, phase, text):
    response = client.post(BASE, json={"phase": phase, "text": text})
    assert response.status_code == 201, response.text
    return response.json()


def test_create_returns_the_stored_item_with_its_phase(client):
    body = add(client, "during", "FOMO")
    assert body["phase"] == "during"
    assert body["text"] == "FOMO"
    assert isinstance(body["id"], int)
    assert body["created_at"] == "2026-12-01T09:00:00+05:30"


def test_surrounding_and_repeated_spaces_are_tidied(client):
    assert add(client, "after", "  Overconfident   (Euphoric) ")["text"] == "Overconfident (Euphoric)"


@pytest.mark.parametrize("phase", ["Before", "mid", "", None])
def test_unknown_phase_is_rejected(client, phase):
    assert client.post(BASE, json={"phase": phase, "text": "Calm"}).status_code == 422


@pytest.mark.parametrize("text", ["", "   "])
def test_blank_text_is_rejected(client, text):
    assert client.post(BASE, json={"phase": "before", "text": text}).status_code == 422


def test_text_longer_than_500_characters_is_rejected(client):
    assert client.post(BASE, json={"phase": "before", "text": "x" * 501}).status_code == 422


def test_list_is_grouped_by_phase_in_trade_order_then_by_text(client):
    add(client, "after", "Resilient")
    add(client, "during", "Stressed")
    add(client, "before", "Focused / Clear-headed")
    add(client, "before", "Confident (Disciplined)")

    listed = client.get(BASE).json()["emotional_states"]
    assert [(row["phase"], row["text"]) for row in listed] == [
        ("before", "Confident (Disciplined)"),
        ("before", "Focused / Clear-headed"),
        ("during", "Stressed"),
        ("after", "Resilient"),
    ]


def test_the_same_text_is_refused_within_a_phase_ignoring_case(client):
    add(client, "during", "FOMO")
    response = client.post(BASE, json={"phase": "during", "text": "fomo"})
    assert response.status_code == 409
    assert response.json() == {"detail": "That emotional state is already in the during trade list."}


def test_the_same_text_may_sit_in_two_phases(client):
    add(client, "before", "Hopeful")
    assert add(client, "during", "Hopeful")["phase"] == "during"


def test_edit_can_move_an_item_to_another_phase(client):
    created = add(client, "during", "Hopeful")
    response = client.put(f"{BASE}/{created['id']}", json={"phase": "after", "text": "Hopeful"})
    assert response.status_code == 200
    assert response.json()["phase"] == "after"


def test_edit_into_a_taken_text_is_refused(client):
    add(client, "after", "Relieved")
    other = add(client, "after", "Frustrated")
    response = client.put(f"{BASE}/{other['id']}", json={"phase": "after", "text": "relieved"})
    assert response.status_code == 409


def test_edit_of_unknown_id_is_not_found(client):
    response = client.put(f"{BASE}/999", json=FOMO)
    assert response.status_code == 404
    assert response.json() == {"detail": "No emotional state with id 999"}


def test_delete_removes_the_item(client):
    created = add(client, "during", "FOMO")
    assert client.delete(f"{BASE}/{created['id']}").json() == {"deleted": created["id"]}
    assert client.get(BASE).json()["emotional_states"] == []


def test_delete_of_unknown_id_is_not_found(client):
    assert client.delete(f"{BASE}/999").status_code == 404


def test_unknown_profile_is_not_found(client):
    assert client.get("/api/v1/profiles/nobody/emotional-states").status_code == 404
