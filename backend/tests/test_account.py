from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import app
from app.models.user import UserSession
from tests.conftest import register


def test_update_name(client):
    register(client)
    res = client.put("/api/account", json={"name": "  Ada Lovelace "})
    assert res.status_code == 200 and res.json()["name"] == "Ada Lovelace"
    assert client.get("/api/auth/me").json()["name"] == "Ada Lovelace"
    assert client.put("/api/account", json={"name": "  "}).status_code == 422


def test_account_endpoints_require_login(client):
    assert client.put("/api/account", json={"name": "x"}).status_code == 401
    assert client.post("/api/account/password", json={"current_password": "a", "new_password": "b" * 8}).status_code == 401


def test_change_password(client):
    register(client)
    wrong = client.post(
        "/api/account/password", json={"current_password": "nope-nope", "new_password": "brand new pass"}
    )
    assert wrong.status_code == 400
    short = client.post(
        "/api/account/password", json={"current_password": "correct horse", "new_password": "short"}
    )
    assert short.status_code == 422

    ok = client.post(
        "/api/account/password",
        json={"current_password": "correct horse", "new_password": "brand new pass"},
    )
    assert ok.status_code == 204
    assert client.get("/api/auth/me").status_code == 200  # this session stays logged in

    client.post("/api/auth/logout")
    old = client.post("/api/auth/login", json={"email": "ada@example.com", "password": "correct horse"})
    assert old.status_code == 401
    new = client.post("/api/auth/login", json={"email": "ada@example.com", "password": "brand new pass"})
    assert new.status_code == 200


def test_change_password_signs_out_other_devices(client, db_session):
    register(client)
    other = TestClient(app)
    assert other.post(
        "/api/auth/login", json={"email": "ada@example.com", "password": "correct horse"}
    ).status_code == 200
    assert other.get("/api/auth/me").status_code == 200
    assert len(list(db_session.scalars(select(UserSession)))) == 2

    client.post(
        "/api/account/password",
        json={"current_password": "correct horse", "new_password": "brand new pass"},
    )
    assert client.get("/api/auth/me").status_code == 200
    assert other.get("/api/auth/me").status_code == 401
