from sqlalchemy import select

from app.models.project import Page, Project
from tests.conftest import register


def make_project(client, name="Sweet Crumb", **extra):
    return client.post("/api/projects", json={"name": name, **extra})


def test_all_endpoints_require_login(client):
    for method, path in [
        ("get", "/api/projects"),
        ("post", "/api/projects"),
        ("get", "/api/projects/1"),
        ("put", "/api/projects/1"),
        ("delete", "/api/projects/1"),
        ("post", "/api/projects/1/duplicate"),
        ("get", "/api/pages/1"),
        ("put", "/api/pages/1"),
    ]:
        assert getattr(client, method)(path).status_code == 401, (method, path)


def test_create_project_makes_default_home_page(client):
    register(client)
    res = make_project(client, business_type="bakery", description="Cakes")
    assert res.status_code == 201
    body = res.json()
    assert body["name"] == "Sweet Crumb" and body["business_type"] == "bakery"
    assert [p["slug"] for p in body["pages"]] == ["home"]


def test_create_validation(client):
    register(client)
    assert make_project(client, name="   ").status_code == 422
    assert make_project(client, name="x" * 101).status_code == 422
    assert make_project(client, business_type="spaceship").status_code == 422
    assert make_project(client, description="x" * 2001).status_code == 422


def test_list_is_scoped_to_user_and_newest_first(client):
    register(client, email="a@example.com", name="A")
    first = make_project(client, name="First").json()
    second = make_project(client, name="Second").json()
    names = [p["name"] for p in client.get("/api/projects").json()]
    assert names == ["Second", "First"]

    client.put(f"/api/projects/{first['id']}", json={"description": "touched"})
    names = [p["name"] for p in client.get("/api/projects").json()]
    assert names == ["First", "Second"]  # edited project moves to the top
    assert second["id"] != first["id"]

    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert client.get("/api/projects").json() == []


def test_user_cannot_touch_another_users_project_or_pages(client):
    register(client, email="a@example.com", name="A")
    pid = make_project(client, name="Private").json()["id"]
    page_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]

    client.post("/api/auth/logout")
    register(client, email="b@example.com", name="B")
    assert client.get(f"/api/projects/{pid}").status_code == 404
    assert client.put(f"/api/projects/{pid}", json={"name": "Hacked"}).status_code == 404
    assert client.delete(f"/api/projects/{pid}").status_code == 404
    assert client.post(f"/api/projects/{pid}/duplicate").status_code == 404
    assert client.get(f"/api/pages/{page_id}").status_code == 404
    assert client.put(f"/api/pages/{page_id}", json={"title": "Hacked"}).status_code == 404

    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "a@example.com", "password": "correct horse"})
    assert client.get(f"/api/projects/{pid}").json()["name"] == "Private"


def test_update_project_partial(client):
    register(client)
    pid = make_project(client, description="old").json()["id"]
    res = client.put(f"/api/projects/{pid}", json={"name": "  Renamed  "})
    assert res.status_code == 200
    assert res.json()["name"] == "Renamed"
    assert res.json()["description"] == "old"  # untouched field survives


HERO = {"id": "hero-1", "type": "hero", "content": {"heading": "Hello"}}


def test_duplicate_copies_pages_independently(client, db_session):
    register(client)
    pid = make_project(client, name="Original").json()["id"]
    page_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]
    client.put(f"/api/pages/{page_id}", json={"content": {"sections": [HERO]}})

    res = client.post(f"/api/projects/{pid}/duplicate")
    assert res.status_code == 201
    copy = res.json()
    assert copy["id"] != pid and copy["name"] == "Original (copy)"
    copy_page_id = copy["pages"][0]["id"]
    assert copy_page_id != page_id
    copied = client.get(f"/api/pages/{copy_page_id}").json()["content"]["sections"]
    assert [(x["id"], x["content"]["heading"]) for x in copied] == [("hero-1", "Hello")]

    # editing the copy must not change the original
    client.put(f"/api/pages/{copy_page_id}", json={"content": {"sections": []}})
    original = client.get(f"/api/pages/{page_id}").json()["content"]["sections"]
    assert [x["id"] for x in original] == ["hero-1"]


def test_duplicate_name_is_truncated_to_fit(client):
    register(client)
    pid = make_project(client, name="x" * 100).json()["id"]
    copy = client.post(f"/api/projects/{pid}/duplicate").json()
    assert len(copy["name"]) == 100 and copy["name"].endswith(" (copy)")


def test_delete_removes_project_and_pages(client, db_session):
    register(client)
    pid = make_project(client).json()["id"]
    assert client.delete(f"/api/projects/{pid}").status_code == 204
    assert client.get(f"/api/projects/{pid}").status_code == 404
    assert db_session.scalar(select(Project)) is None
    assert db_session.scalar(select(Page)) is None


def test_page_update_and_size_limit(client):
    register(client)
    pid = make_project(client).json()["id"]
    page_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]

    ok = client.put(f"/api/pages/{page_id}", json={"title": "Landing", "content": {"sections": [HERO]}})
    assert ok.status_code == 200 and ok.json()["title"] == "Landing"

    huge = {"sections": ["x" * 1_100_000]}
    assert client.put(f"/api/pages/{page_id}", json={"content": huge}).status_code == 422
    assert client.put(f"/api/pages/{page_id}", json={"content": "not an object"}).status_code == 422


def test_project_limit(client, monkeypatch):
    from app.api import projects

    monkeypatch.setattr(projects, "MAX_PROJECTS_PER_USER", 2)
    register(client)
    assert make_project(client, name="1").status_code == 201
    assert make_project(client, name="2").status_code == 201
    assert make_project(client, name="3").status_code == 409


def test_timestamps_are_serialized_as_utc(client):
    register(client)
    body = make_project(client).json()
    assert body["created_at"].endswith("Z") or body["created_at"].endswith("+00:00")
    assert body["updated_at"].endswith("Z") or body["updated_at"].endswith("+00:00")
    me = client.get("/api/auth/me").json()
    assert me["created_at"].endswith("Z") or me["created_at"].endswith("+00:00")


def test_saved_page_content_is_validated_and_normalised(client):
    register(client)
    pid = make_project(client).json()["id"]
    page_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]
    put = lambda sections: client.put(f"/api/pages/{page_id}", json={"content": {"sections": sections}})  # noqa: E731

    ok = put([HERO])
    assert ok.status_code == 200
    saved = ok.json()["content"]["sections"][0]
    assert saved["variant"] == "a" and saved["style"]["padding_y"] == "md"  # defaults filled in

    bad_cases = {
        "unknown type": [{"id": "x-1", "type": "script", "content": {}}],
        "javascript link": [{**HERO, "content": {"heading": "x", "cta_primary": {"label": "Go", "href": "javascript:alert(1)"}}}],
        "bad color": [{**HERO, "style": {"background_color": "red"}}],
        "missing heading": [{"id": "hero-1", "type": "hero", "content": {}}],
        "duplicate ids": [HERO, HERO],
        "too many sections": [{**HERO, "id": f"hero-{i}"} for i in range(31)],
    }
    for name, sections in bad_cases.items():
        res = put(sections)
        assert res.status_code == 422, name
    assert "Invalid page content" in put(bad_cases["unknown type"]).json()["detail"][0]["msg"]
    # a rejected save leaves the stored page unchanged
    stored = client.get(f"/api/pages/{page_id}").json()["content"]["sections"]
    assert [x["id"] for x in stored] == ["hero-1"]


def test_html_text_is_stored_verbatim_as_data(client):
    register(client)
    pid = make_project(client).json()["id"]
    page_id = client.get(f"/api/projects/{pid}").json()["pages"][0]["id"]
    evil = {**HERO, "content": {"heading": "<img src=x onerror=alert(1)>"}}
    res = client.put(f"/api/pages/{page_id}", json={"content": {"sections": [evil]}})
    assert res.status_code == 200
    assert res.json()["content"]["sections"][0]["content"]["heading"] == "<img src=x onerror=alert(1)>"


def test_project_theme_can_be_saved_and_is_validated(client):
    register(client)
    project = make_project(client).json()
    ok = client.put(f"/api/projects/{project['id']}", json={"theme": {"primary": "#FF0000", "font": "serif"}})
    assert ok.status_code == 200
    assert ok.json()["theme"]["primary"] == "#ff0000"
    assert ok.json()["theme"]["font"] == "serif"
    assert ok.json()["theme"]["background"] == "#ffffff"  # defaults filled in

    for bad in ({"primary": "red"}, {"primary": "url(javascript:alert(1))"}, {"font": "comic"}):
        assert client.put(f"/api/projects/{project['id']}", json={"theme": bad}).status_code == 422
    # a failed update leaves the saved theme alone
    assert client.get(f"/api/projects/{project['id']}").json()["theme"]["primary"] == "#ff0000"
    # the monospace "tech" font is allowed
    mono = client.put(f"/api/projects/{project['id']}", json={"theme": {"font": "mono"}})
    assert mono.status_code == 200 and mono.json()["theme"]["font"] == "mono"
