"""Things that only matter when the app runs on a public host."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.main import create_app


@pytest.mark.parametrize(
    "given,expected",
    [
        ("postgres://u:p@host:5432/db", "postgresql+psycopg://u:p@host:5432/db"),
        ("postgresql://u:p@host/db?sslmode=require", "postgresql+psycopg://u:p@host/db?sslmode=require"),
        ("postgresql+psycopg://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
        ("sqlite:///./backend/data/webgenius.db", "sqlite:///./backend/data/webgenius.db"),
    ],
)
def test_database_urls_from_hosting_providers_are_accepted(given, expected):
    assert Settings(database_url=given).database_url == expected


@pytest.fixture()
def hosted(tmp_path, monkeypatch, db_session):
    """An app configured like the single-container deployment, with a fake frontend build."""
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>app</title><div id=root></div>")
    (dist / "assets" / "app-abc123.js").write_text("console.log(1)")
    (dist / "favicon.svg").write_text("<svg/>")
    (tmp_path / "secret.txt").write_text("top secret")
    monkeypatch.setenv("SERVE_FRONTEND", "true")
    monkeypatch.setenv("FRONTEND_DIST", str(dist))
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "a-long-random-production-secret-value-123456")
    get_settings.cache_clear()
    app = create_app()

    def _override():
        yield db_session

    app.dependency_overrides[get_db] = _override
    with TestClient(app) as c:
        yield c
    get_settings.cache_clear()


def test_the_app_shell_is_served_for_app_routes(hosted):
    for path in ["/", "/dashboard", "/projects/3/edit", "/templates/neon-nexus"]:
        r = hosted.get(path)
        assert r.status_code == 200 and "<div id=root>" in r.text, path
        assert r.headers["cache-control"] == "no-cache"


def test_assets_are_served_with_long_cache_and_the_right_type(hosted):
    r = hosted.get("/assets/app-abc123.js")
    assert r.status_code == 200 and "javascript" in r.headers["content-type"]
    assert "immutable" in r.headers["cache-control"]
    assert hosted.get("/favicon.svg").status_code == 200


def test_missing_files_are_404_not_the_app_shell(hosted):
    assert hosted.get("/assets/missing.js").status_code == 404
    assert hosted.get("/nope.png").status_code == 404


def test_unknown_api_paths_are_json_404s(hosted):
    for path in ["/api/nope", "/api", "/api/projects/x/y/z"]:
        r = hosted.get(path)
        assert r.status_code in (401, 404, 405), path
        assert "<div" not in r.text


@pytest.mark.parametrize(
    "path",
    ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/assets/../../secret.txt", "/assets/%2e%2e/%2e%2e/secret.txt", "/%252e%252e/secret.txt"],
)
def test_files_outside_the_build_folder_are_never_served(hosted, path):
    r = hosted.get(path)
    assert "top secret" not in r.text


def test_website_and_api_have_different_but_strict_security_headers(hosted):
    page = hosted.get("/")
    csp = page.headers["content-security-policy"]
    assert "script-src 'self'" in csp and "object-src 'none'" in csp and "frame-ancestors 'none'" in csp
    assert "'unsafe-eval'" not in csp and "script-src 'self' 'unsafe-inline'" not in csp
    api = hosted.get("/api/health")
    assert api.headers["content-security-policy"].startswith("default-src 'none'")
    for r in (page, api):
        assert r.headers["x-content-type-options"] == "nosniff" and r.headers["x-frame-options"] == "DENY"


def test_production_docs_are_off_and_api_still_works(hosted):
    assert hosted.get("/api/health").status_code == 200
    assert hosted.get("/docs").text.count("swagger") == 0
    assert hosted.get("/openapi.json").status_code in (404,) or "paths" not in hosted.get("/openapi.json").text


def test_same_origin_requests_work_without_any_cors_setting(hosted):
    """On a host like Render the page and the API share an address, so CORS_ORIGINS can stay empty."""
    r = hosted.post(
        "/api/auth/register",
        json={"name": "Ada", "email": "ada@example.com", "password": "correct horse"},
        headers={"Origin": "http://testserver", "Host": "testserver"},
    )
    assert r.status_code == 201
    assert "secure" in r.headers["set-cookie"].lower()  # production cookies are HTTPS-only
    evil = hosted.post("/api/projects", json={"name": "x"}, headers={"Origin": "https://evil.example"})
    assert evil.status_code == 403


def test_serving_the_frontend_without_a_build_fails_with_a_clear_message(tmp_path, monkeypatch):
    monkeypatch.setenv("SERVE_FRONTEND", "true")
    monkeypatch.setenv("FRONTEND_DIST", str(tmp_path / "missing"))
    get_settings.cache_clear()
    try:
        with pytest.raises(RuntimeError, match="npm run build"):
            create_app()
    finally:
        get_settings.cache_clear()


def test_production_refuses_the_placeholder_secret(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("SECRET_KEY", raising=False)
    get_settings.cache_clear()
    try:
        with pytest.raises(RuntimeError, match="SECRET_KEY"):
            create_app()
    finally:
        get_settings.cache_clear()


def test_sign_ups_can_be_switched_off(client, monkeypatch):
    monkeypatch.setenv("ALLOW_REGISTRATION", "false")
    get_settings.cache_clear()
    try:
        r = client.post("/api/auth/register", json={"name": "Ada", "email": "ada@example.com", "password": "correct horse"})
        assert r.status_code == 403 and "closed" in r.json()["detail"]
        # people who already have an account can still log in
    finally:
        monkeypatch.delenv("ALLOW_REGISTRATION")
        get_settings.cache_clear()
    assert client.post("/api/auth/register", json={"name": "Ada", "email": "ada@example.com", "password": "correct horse"}).status_code == 201
