"""Security checks that apply to the whole API, not to one feature."""

import re

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.site_templates import TEMPLATES
from tests.conftest import register

# Everything else under /api needs a signed-in user.
PUBLIC = {
    ("GET", "/api/health"),
    ("GET", "/api/templates"),
    ("GET", "/api/templates/{template_id}"),
    ("POST", "/api/auth/register"),
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/logout"),
}


def all_operations():
    ops = []
    for path, methods in app.openapi()["paths"].items():
        for method in methods:
            if method.upper() in {"GET", "POST", "PUT", "PATCH", "DELETE"}:
                ops.append((method.upper(), path))
    return sorted(ops)


def fill(path: str) -> str:
    return re.sub(r"\{[^}]+\}", "1", path)


def test_the_route_inventory_is_not_empty():
    assert len(all_operations()) >= 25


@pytest.mark.parametrize("method,path", [op for op in all_operations() if op not in PUBLIC])
def test_every_non_public_route_rejects_anonymous_users(client, method, path):
    res = client.request(method, fill(path), json={} if method in {"POST", "PUT", "PATCH"} else None)
    assert res.status_code == 401, f"{method} {path} answered {res.status_code} without a login"


def test_no_route_that_changes_data_is_a_GET():
    """GET must be safe to repeat (and to trigger from another site)."""
    allowed_get_downloads = {"/api/export/{project_id}"}  # read-only ZIP build
    for method, path in all_operations():
        if method == "GET" and any(w in path for w in ("delete", "duplicate", "use", "apply", "logout")):
            assert path in allowed_get_downloads, path


# ------------------------------------------------------------------ other people's data
def two_users(client):
    register(client, email="a@example.com", name="A")
    pid = client.post("/api/projects", json={"name": "Private A"}).json()["id"]
    project = client.get(f"/api/projects/{pid}").json()
    page_id = project["pages"][0]["id"]
    client.put(f"/api/pages/{page_id}", json={"content": {"sections": [{"id": "hero", "type": "hero", "variant": "a", "content": {"heading": "Secret plan"}}]}})
    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    return pid, page_id


def test_a_second_user_cannot_read_or_change_anything_of_the_first(client):
    pid, page_id = two_users(client)
    tpl = TEMPLATES[0].id
    calls = [
        ("GET", f"/api/projects/{pid}", None),
        ("PUT", f"/api/projects/{pid}", {"name": "x"}),
        ("DELETE", f"/api/projects/{pid}", None),
        ("POST", f"/api/projects/{pid}/duplicate", None),
        ("GET", f"/api/pages/{page_id}", None),
        ("PUT", f"/api/pages/{page_id}", {"title": "x"}),
        ("GET", f"/api/export/{pid}", None),
        ("GET", f"/api/export/{pid}/summary", None),
        ("POST", f"/api/templates/{tpl}/apply", {"project_id": pid, "replace_existing": True}),
    ]
    for method, url, body in calls:
        res = client.request(method, url, json=body)
        assert res.status_code == 404, f"{method} {url} -> {res.status_code}"
        assert "Secret plan" not in res.text and "Private A" not in res.text
    # ...and the same call for an id that does not exist looks identical (no way to probe for ids)
    real = client.get(f"/api/projects/{pid}")
    fake = client.get("/api/projects/987654")
    assert real.status_code == fake.status_code and real.json() == fake.json()
    assert client.get("/api/projects").json() == []


def test_ai_endpoints_do_not_work_on_other_peoples_projects(client):
    pid, page_id = two_users(client)
    paths = [p for m, p in all_operations() if p.startswith("/api/ai") and m == "POST"]
    assert paths, "expected AI routes"
    for path in paths:
        url = re.sub(r"\{project_id\}", str(pid), re.sub(r"\{page_id\}", str(page_id), path))
        if "{" in url:
            continue
        res = client.post(url, json={})
        assert res.status_code in (404, 422), f"{path} -> {res.status_code}"
        assert "Secret plan" not in res.text


# ------------------------------------------------------------------------ session / cookie
def test_session_cookie_flags_and_logout_really_ends_the_session(client):
    res = register(client)
    cookie = res.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie and "path=/" in cookie
    token = client.cookies.get("wg_session")
    assert token and len(token) >= 32
    assert client.post("/api/auth/logout").status_code == 204
    stolen = TestClient(app)
    stolen.cookies.set("wg_session", token)
    assert stolen.get("/api/auth/me").status_code == 401  # the old token is dead server-side


def test_garbage_session_cookies_are_just_logged_out(client):
    for value in ["", "x", "a" * 5000, "' OR 1=1 --", "../../etc/passwd", "%00"]:
        c = TestClient(app)
        c.cookies.set("wg_session", value)
        assert c.get("/api/auth/me").status_code == 401


def test_responses_never_contain_password_hashes(client):
    register(client)
    for url in ["/api/auth/me", "/api/projects"]:
        text = client.get(url).text.lower()
        assert "argon2" not in text and "password" not in text and "token_hash" not in text


# ----------------------------------------------------------------------- headers, CORS, CSRF
def test_security_headers_on_api_responses(client):
    res = client.get("/api/health")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "no-referrer"
    assert res.headers["cache-control"] == "no-store"
    assert "default-src 'none'" in res.headers["content-security-policy"]


def test_cross_site_writes_are_blocked_even_with_a_valid_cookie(client):
    register(client)
    evil = {"Origin": "https://evil.example"}
    assert client.post("/api/projects", json={"name": "x"}, headers=evil).status_code == 403
    assert client.put("/api/account", json={"name": "x"}, headers=evil).status_code == 403
    assert client.post("/api/account/delete", json={"password": "correct horse"}, headers=evil).status_code == 403
    assert client.get("/api/projects").json() == []  # nothing was created
    ok = client.post("/api/projects", json={"name": "x"}, headers={"Origin": "http://localhost:5173"})
    assert ok.status_code == 201


def test_cors_does_not_grant_other_sites_access(client):
    res = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in res.headers
    pre = client.options(
        "/api/projects",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in pre.headers
    good = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert good.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert good.headers["access-control-allow-credentials"] == "true"


# ---------------------------------------------------------------------------- big / odd input
def test_oversized_bodies_are_refused(client):
    register(client)
    big = "x" * (3 * 1024 * 1024)
    res = client.post("/api/projects", content=('{"name":"' + big + '"}').encode(), headers={"Content-Type": "application/json"})
    assert res.status_code == 413


def test_oversized_bodies_without_a_content_length_are_refused_too(client):
    register(client)

    def chunks():
        for _ in range(6):
            yield b"x" * (512 * 1024)

    res = client.post("/api/projects", content=chunks(), headers={"Content-Type": "application/json"})
    assert res.status_code == 413


@pytest.mark.parametrize(
    "name",
    ["Robert'); DROP TABLE projects;--", '" OR ""="', "<script>alert(1)</script>", "../../etc/passwd", "😀" * 20, "a\u0000b"],
)
def test_hostile_text_is_stored_as_plain_text(client, name):
    register(client)
    res = client.post("/api/projects", json={"name": name})
    if res.status_code == 201:
        assert client.get(f"/api/projects/{res.json()['id']}").json()["name"] == name.strip()
        assert len(client.get("/api/projects").json()) == 1
    else:
        assert res.status_code == 422  # rejected cleanly, never a 500


def test_unexpected_errors_do_not_leak_details(client):
    res = client.get("/api/projects/not-a-number")
    assert res.status_code in (401, 422)
    assert "Traceback" not in res.text and "sqlalchemy" not in res.text.lower()


def test_ollama_must_stay_local():
    from app.core.config import Settings

    with pytest.raises(ValueError):
        Settings(ollama_base_url="http://203.0.113.5:11434", allow_remote_ollama=False)
    Settings(ollama_base_url="http://127.0.0.1:11434")
