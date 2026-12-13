from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.models.user import User, UserSession
from tests.conftest import register


def test_register_creates_user_and_logs_in(client, db_session):
    res = register(client)
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "ada@example.com"
    assert "password" not in body and "password_hash" not in body
    assert client.get("/api/auth/me").json()["name"] == "Ada"

    user = db_session.scalar(select(User))
    assert user.password_hash.startswith("$argon2")
    assert "correct horse" not in user.password_hash


def test_session_cookie_is_httponly_and_token_stored_hashed(client, db_session):
    res = register(client)
    cookie = res.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    raw_token = client.cookies.get("wg_session")
    stored = db_session.scalar(select(UserSession))
    assert raw_token and stored.token_hash != raw_token


def test_register_email_is_case_insensitive_and_unique(client):
    assert register(client, email="Ada@Example.com").status_code == 201
    dup = register(client, email="ada@example.com")
    assert dup.status_code == 409


def test_register_validation(client):
    assert register(client, password="short").status_code == 422
    assert register(client, email="not-an-email").status_code == 422
    assert register(client, name="   ").status_code == 422


def test_login_success_and_failure(client):
    register(client)
    client.post("/api/auth/logout")

    bad = client.post("/api/auth/login", json={"email": "ada@example.com", "password": "wrong-password"})
    assert bad.status_code == 401
    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "whatever1"})
    assert unknown.status_code == 401
    assert unknown.json()["detail"] == bad.json()["detail"]  # no account enumeration

    ok = client.post("/api/auth/login", json={"email": "ADA@example.com", "password": "correct horse"})
    assert ok.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_me_requires_authentication(client):
    assert client.get("/api/auth/me").status_code == 401


def test_logout_invalidates_session_server_side(client, db_session):
    register(client)
    token = client.cookies.get("wg_session")
    assert client.post("/api/auth/logout").status_code == 204
    assert db_session.scalar(select(UserSession)) is None

    client.cookies.set("wg_session", token)  # replay the old cookie
    assert client.get("/api/auth/me").status_code == 401


def test_expired_session_is_rejected(client, db_session):
    register(client)
    session = db_session.scalar(select(UserSession))
    session.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()
    assert client.get("/api/auth/me").status_code == 401


def test_login_is_rate_limited(client):
    register(client)
    client.post("/api/auth/logout")
    creds = {"email": "ada@example.com", "password": "wrong-password"}
    for _ in range(5):
        assert client.post("/api/auth/login", json=creds).status_code == 401
    assert client.post("/api/auth/login", json=creds).status_code == 429
    # even the right password is blocked while the limit is active
    good = {"email": "ada@example.com", "password": "correct horse"}
    assert client.post("/api/auth/login", json=good).status_code == 429


def test_users_get_separate_sessions(client):
    register(client, email="a@example.com", name="A")
    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert client.get("/api/auth/me").json()["email"] == "b@example.com"
