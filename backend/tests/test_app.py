from fastapi.testclient import TestClient
from backend.app import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_login_and_role():
    response = client.post("/api/auth/login", json={"email": "donor@foodshare.in", "password": "demo123"})
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "Donor"


def test_rejects_invalid_login():
    response = client.post("/api/auth/login", json={"email": "donor@foodshare.in", "password": "wrong"})
    assert response.status_code == 401


def test_matching_returns_ranked_ngos():
    response = client.get("/api/donations/FD-2026-1048/matches")
    assert response.status_code == 200
    matches = response.json()
    assert matches
    assert matches[0]["score"] >= matches[-1]["score"]


def test_rejects_non_positive_quantity():
    response = client.post("/api/donations", json={
        "food_name": "Rice", "category": "Prepared meals", "quantity_kg": 0,
        "meal_portions": 10, "preparation_time": "2026-11-28T16:00:00+05:30",
        "consumption_deadline": "2026-11-28T20:00:00+05:30",
        "storage_conditions": "4 C", "packaging": "Sealed containers",
        "area": "HSR Layout",
    })
    assert response.status_code == 422
