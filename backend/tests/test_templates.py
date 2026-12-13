import re

import pytest

from app.ai.spec import PageBody
from app.site_templates import TEMPLATES, get_template
from tests.test_projects import register  # noqa: F401  (shared helper)


def test_there_are_several_templates_with_unique_ids():
    ids = [t.id for t in TEMPLATES]
    assert len(ids) >= 8 and len(ids) == len(set(ids))


@pytest.mark.parametrize("t", TEMPLATES, ids=lambda t: t.id)
def test_every_template_is_valid_and_its_links_work(t):
    spec = t.spec  # raises if it does not match the same schema AI output must match
    slugs = {p.slug for p in spec.pages}
    for p in spec.pages:
        PageBody.model_validate({"sections": [s.model_dump(mode="json") for s in p.sections]})
        ids = {s.id for s in p.sections}
        text = str([s.model_dump(mode="json") for s in p.sections])
        for anchor in re.findall(r"'href': '#([a-z0-9-]+)'", text) + re.findall(r"'cta_href': '#([a-z0-9-]+)'", text):
            assert anchor in ids, f"{t.id}/{p.slug}: #{anchor} points at no section"
        for target in re.findall(r"'(?:cta_)?href': 'page:([a-z0-9-]+)'", text):
            assert target in slugs, f"{t.id}/{p.slug}: page:{target} does not exist"


@pytest.mark.parametrize("t", TEMPLATES, ids=lambda t: t.id)
def test_templates_do_not_invent_facts(t):
    text = str(t.pages).lower()
    # no real-looking contact details, prices, or review attributions
    assert not re.search(r"[\w.]+@[\w.]+\.\w+", text)
    assert not re.search(r"\+?\d[\d\s-]{7,}", text)
    assert not re.search(r"[$£€]\s?\d", text)
    assert t.notes, "every template tells people what to replace"


def test_templates_are_public_and_listed(client):
    r = client.get("/api/templates")
    assert r.status_code == 200
    data = r.json()
    assert {x["id"] for x in data} == {t.id for t in TEMPLATES}
    assert all(x["pages"] and x["theme"]["primary"] for x in data)


def test_get_one_and_unknown(client):
    assert client.get("/api/templates/cozy-table").json()["name"] == "Cozy Table"
    assert client.get("/api/templates/nope").status_code == 404


def test_use_creates_a_project_with_the_content(client):
    register(client)
    r = client.post("/api/templates/cozy-table/use", json={"name": "  My Place  "})
    assert r.status_code == 201
    project = r.json()
    assert project["name"] == "My Place"
    assert project["business_type"] == "restaurant"
    assert project["theme"]["primary"] == "#b45309"
    assert [p["slug"] for p in project["pages"]] == ["home", "menu"]
    page = client.get(f"/api/pages/{project['pages'][0]['id']}").json()
    assert page["content"]["sections"][0]["type"] == "navbar"
    # name defaults to the template's
    assert client.post("/api/templates/fresh-bake/use", json={}).json()["name"] == "Fresh Bake"
    # and it is the user's own copy: editing it does not touch the template
    client.put(f"/api/pages/{project['pages'][0]['id']}", json={"content": {"sections": []}})
    assert get_template("cozy-table").spec.pages[0].sections


def test_use_requires_login_and_known_template(client):
    assert client.post("/api/templates/cozy-table/use", json={}).status_code == 401
    register(client)
    assert client.post("/api/templates/nope/use", json={}).status_code == 404


def test_apply_to_existing_project(client):
    register(client)
    project = client.post("/api/projects", json={"name": "Empty one"}).json()
    r = client.post("/api/templates/care-clinic/apply", json={"project_id": project["id"]})
    assert r.status_code == 200
    assert r.json()["name"] == "Empty one"  # keeps its own name
    assert r.json()["theme"]["primary"] == "#0e7490"
    # now it has content, so a second apply must be confirmed
    again = client.post("/api/templates/learn-hub/apply", json={"project_id": project["id"]})
    assert again.status_code == 409
    ok = client.post("/api/templates/learn-hub/apply", json={"project_id": project["id"], "replace_existing": True})
    assert ok.status_code == 200 and ok.json()["theme"]["primary"] == "#7c3aed"


def test_cannot_apply_to_someone_elses_project(client):
    register(client, email="a@example.com")
    project = client.post("/api/projects", json={"name": "Mine"}).json()
    client.post("/api/auth/logout")
    register(client, email="b@example.com")
    r = client.post("/api/templates/care-clinic/apply", json={"project_id": project["id"]})
    assert r.status_code == 404
