import json

import httpx
import pytest
from sqlalchemy import select

from app.ai.providers import OllamaProvider
from app.core.rate_limit import generation_limiter
from app.models.generation import Generation
from tests.conftest import register
from tests.test_ai_providers import GOOD_COPY, MODEL, chat_reply
from tests.test_ai_spec_builder import PROMPT

BODY = {
    "business_name": "Sweet Crumb",
    "business_type": "bakery",
    "description": PROMPT,
    "colors": "purple and cream",
    "pages": ["Home", "About", "Contact"],
}


def new_project(client, name="Sweet Crumb"):
    return client.post("/api/projects", json={"name": name, "business_type": "bakery"}).json()["id"]


def generate(client, pid, **extra):
    return client.post("/api/ai/generate", json={**BODY, "project_id": pid, "provider": "mock", **extra})


@pytest.fixture()
def fake_ollama(monkeypatch):
    """Route provider 'ollama' to a stubbed HTTP handler; returns a setter for the handler."""
    state = {"handler": lambda r: chat_reply(json.dumps(GOOD_COPY))}
    from app.api import ai as ai_api

    real = ai_api.get_provider

    def fake_get_provider(name=None, settings=None):
        if name == "ollama":
            return OllamaProvider(
                "http://127.0.0.1:11434", MODEL, transport=httpx.MockTransport(lambda r: state["handler"](r))
            )
        return real(name, settings)

    monkeypatch.setattr(ai_api, "get_provider", fake_get_provider)
    return lambda handler: state.update(handler=handler)


def page_ids_content(client, pid):
    pages = client.get(f"/api/projects/{pid}").json()["pages"]
    return [(p["slug"], client.get(f"/api/pages/{p['id']}").json()["content"]) for p in pages]


def test_all_ai_endpoints_require_login(client):
    assert client.get("/api/ai/status").status_code == 401
    for path in ["generate", "regenerate", "improve-section"]:
        assert client.post(f"/api/ai/{path}", json={}).status_code == 401


def test_status_lists_both_providers_honestly(client, fake_ollama):
    register(client)
    fake_ollama(lambda r: httpx.Response(200, json={"models": [{"name": "llama3:8b"}]}))
    data = client.get("/api/ai/status").json()
    by_name = {p["name"]: p for p in data["providers"]}
    assert data["default_provider"] == "mock"
    assert by_name["mock"]["is_real_ai"] is False and by_name["mock"]["state"] == "ready"
    assert by_name["ollama"]["is_real_ai"] is True and by_name["ollama"]["state"] == "model_missing"
    assert "ollama pull" in by_name["ollama"]["message"]


def test_generate_with_mock_fills_project(client, db_session):
    register(client)
    pid = new_project(client)
    res = generate(client, pid)
    assert res.status_code == 200
    body = res.json()
    assert body["provider"] == "mock" and body["is_real_ai"] is False and body["model"] is None
    assert body["project"]["theme"]["primary"] == "#6d28d9" and body["project"]["theme"]["background"] == "#fbf6ee"
    assert [p["slug"] for p in body["project"]["pages"]] == ["home", "about", "contact"]
    assert any("Testimonials are placeholders" in w for w in body["warnings"])

    stored = dict(page_ids_content(client, pid))
    assert [s["type"] for s in stored["home"]["sections"]][:2] == ["navbar", "hero"]

    row = db_session.scalar(select(Generation))
    assert (row.kind, row.provider, row.status, row.project_id) == ("generate", "mock", "succeeded", pid)
    assert row.request["business_name"] == "Sweet Crumb" and row.result["pages"][0]["slug"] == "home"


def test_generate_validates_input(client):
    register(client)
    pid = new_project(client)
    assert generate(client, pid, description="too short").status_code == 422
    assert generate(client, pid, business_name="  ").status_code == 422
    assert generate(client, pid, sections=["script"]).status_code == 422
    assert generate(client, pid, style="gothic").status_code == 422
    assert generate(client, pid, provider="openai").status_code == 422
    assert generate(client, 99999).status_code == 404


def test_generate_will_not_silently_overwrite_content(client):
    register(client)
    pid = new_project(client)
    assert generate(client, pid).status_code == 200
    again = generate(client, pid)
    assert again.status_code == 409 and "replace" in again.json()["detail"].lower()
    assert generate(client, pid, replace_existing=True).status_code == 200


def test_cannot_generate_into_another_users_project(client):
    register(client, email="a@example.com", name="A")
    pid = new_project(client)
    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert generate(client, pid).status_code == 404
    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "a@example.com", "password": "correct horse"})
    assert all(not c["sections"] for _, c in page_ids_content(client, pid))  # untouched


def test_regenerate_reuses_last_request(client, db_session):
    register(client)
    pid = new_project(client)
    nothing = client.post("/api/ai/regenerate", json={"project_id": pid, "provider": "mock"})
    assert nothing.status_code == 409 and "nothing to regenerate" in nothing.json()["detail"].lower()

    generate(client, pid, colors="red")
    res = client.post("/api/ai/regenerate", json={"project_id": pid, "provider": "mock"})
    assert res.status_code == 200
    assert res.json()["project"]["theme"]["primary"] == "#b91c1c"  # reused colors="red"
    assert [g.kind for g in db_session.scalars(select(Generation).order_by(Generation.id))] == ["generate", "regenerate"]


def test_regenerate_is_scoped_to_owner(client):
    register(client, email="a@example.com", name="A")
    pid = new_project(client)
    generate(client, pid)
    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert client.post("/api/ai/regenerate", json={"project_id": pid}).status_code == 404


def test_generate_with_ollama_marks_result_as_real_ai(client, fake_ollama):
    register(client)
    pid = new_project(client)
    res = generate(client, pid, provider="ollama", colors="")
    assert res.status_code == 200
    body = res.json()
    assert body["is_real_ai"] is True and body["model"] == MODEL and body["provider"] == "ollama"
    assert body["project"]["theme"]["primary"] == "#7c3aed"
    hero = dict(page_ids_content(client, pid))["home"]["sections"][1]
    assert hero["content"]["heading"] == "Bread with soul"


@pytest.mark.parametrize(
    "handler, expected_status, fragment",
    [
        (lambda r: httpx.Response(404, json={"error": "model not found"}), 503, "ollama pull"),
        (lambda r: chat_reply("garbage"), 502, "valid JSON"),
        (lambda r: httpx.Response(500, json={"error": "boom"}), 502, "boom"),
        (lambda r: (_ for _ in ()).throw(httpx.ConnectError("refused")), 503, "ollama serve"),
        (lambda r: (_ for _ in ()).throw(httpx.ReadTimeout("slow")), 504, "too long"),
    ],
)
def test_ollama_failures_give_helpful_errors_and_change_nothing(
    client, db_session, fake_ollama, handler, expected_status, fragment
):
    register(client)
    pid = new_project(client)
    fake_ollama(handler)
    res = generate(client, pid, provider="ollama")
    assert res.status_code == expected_status and fragment in res.json()["detail"]
    # the project is untouched and the failure is recorded
    assert all(not c["sections"] for _, c in page_ids_content(client, pid))
    row = db_session.scalar(select(Generation))
    assert row.status == "failed" and row.provider == "ollama" and fragment in row.error and row.result is None
    # no silent fallback to the mock: nothing was generated
    assert client.get(f"/api/projects/{pid}").json()["theme"] is None


def test_failed_generation_does_not_destroy_existing_site(client, fake_ollama):
    register(client)
    pid = new_project(client)
    generate(client, pid)
    before = page_ids_content(client, pid)
    fake_ollama(lambda r: chat_reply("garbage"))
    res = generate(client, pid, provider="ollama", replace_existing=True)
    assert res.status_code == 502
    assert page_ids_content(client, pid) == before


def test_generation_is_rate_limited(client, monkeypatch):
    from app.core import rate_limit

    monkeypatch.setattr(generation_limiter, "max_attempts", 3)
    register(client)
    pid = new_project(client)
    assert generate(client, pid).status_code == 200
    assert generate(client, pid, replace_existing=True).status_code == 200
    assert generate(client, pid, replace_existing=True).status_code == 200
    blocked = generate(client, pid, replace_existing=True)
    assert blocked.status_code == 429 and "too quickly" in blocked.json()["detail"]
    assert rate_limit.generation_limiter is generation_limiter


def test_improve_section_returns_suggestion_without_saving(client, db_session):
    register(client)
    pid = new_project(client)
    generate(client, pid)
    pages = client.get(f"/api/projects/{pid}").json()["pages"]
    home_id = next(p["id"] for p in pages if p["slug"] == "home")
    before = client.get(f"/api/pages/{home_id}").json()["content"]

    res = client.post(
        "/api/ai/improve-section",
        json={"page_id": home_id, "section_id": "about-1", "instruction": "make it shorter", "provider": "mock"},
    )
    assert res.status_code == 200
    out = res.json()
    assert out["is_real_ai"] is False and out["section"]["id"] == "about-1"
    assert len(out["section"]["content"]["body"]) < len(
        next(s for s in before["sections"] if s["id"] == "about-1")["content"]["body"]
    )
    assert client.get(f"/api/pages/{home_id}").json()["content"] == before  # not saved
    assert db_session.scalars(select(Generation).where(Generation.kind == "improve_section")).first() is not None


def test_improve_section_errors_and_ownership(client, fake_ollama):
    register(client, email="a@example.com", name="A")
    pid = new_project(client)
    generate(client, pid)
    home_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]
    ask = lambda **kw: client.post(  # noqa: E731
        "/api/ai/improve-section",
        json={"page_id": home_id, "section_id": "about-1", "instruction": "x", "provider": "mock", **kw},
    )
    assert ask(section_id="nope-9").status_code == 404
    assert ask(instruction="").status_code == 422

    fake_ollama(lambda r: chat_reply(json.dumps({"body": "no heading, so invalid"})))
    bad = ask(provider="ollama")
    assert bad.status_code == 502 and "discarded" in bad.json()["detail"]

    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert ask().status_code == 404
