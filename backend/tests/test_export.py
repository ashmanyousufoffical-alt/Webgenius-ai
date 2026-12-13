import io
import json
import re
import zipfile
from pathlib import Path

import pytest

from app.export import html_site
from app.export.exporter import (
    ExportError,
    ExportResult,
    build_export,
    build_spec,
    package_slug,
    safe_archive_path,
)
from app.site_templates import TEMPLATES
from tests.test_projects import make_project, register


def pages_of(t):
    return [(p.title, p.slug, {"sections": [s.model_dump(mode="json") for s in p.sections]}) for p in t.spec.pages]


def export_template(t, fmt):
    return build_export(fmt, t.name, "", t.theme, pages_of(t))


# ------------------------------------------------------------------ every template
@pytest.mark.parametrize("t", TEMPLATES, ids=lambda t: t.id)
@pytest.mark.parametrize("fmt", ["html", "react"])
def test_every_template_exports_to_a_valid_zip(t, fmt):
    result = export_template(t, fmt)
    data = result.to_zip()
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        assert zf.testzip() is None
        names = zf.namelist()
    assert all(n.startswith(result.folder + "/") for n in names)
    assert not any(".." in n.split("/") or n.startswith("/") or "\\" in n for n in names)
    assert f"{result.folder}/README.md" in names
    # templates only use valid links, so there is nothing to warn about
    assert result.warnings == []


@pytest.mark.parametrize("t", TEMPLATES, ids=lambda t: t.id)
def test_html_export_has_working_navigation_and_every_style_it_uses(t):
    result = export_template(t, "html")
    css = result.files["css/styles.css"].decode()
    htmls = {k: v.decode() for k, v in result.files.items() if k.endswith(".html")}
    assert "index.html" in htmls
    assert len(htmls) == len(t.spec.pages)
    anchor_ok = {"group", "hidden"}
    for name, doc in htmls.items():
        ids = set(re.findall(r'\sid="([^"]+)"', doc))
        for href in re.findall(r'href="([^"]*)"', doc):
            if href.startswith("#") and href != "#":
                assert href[1:] in ids, f"{name}: {href} points at nothing"
            elif href.endswith(".html"):
                assert href in htmls, f"{name}: {href} is not exported"
        for cls in re.findall(r'class="([^"]*)"', doc):
            for tok in cls.split():
                if tok in anchor_ok or tok.startswith("lucide"):
                    continue
                selector = "." + re.sub(r"([^a-zA-Z0-9_-])", r"\\\1", tok)
                assert selector in css, f"{t.id}: style missing for class {tok}"
    assert "javascript:" not in "".join(htmls.values()).lower()


# ------------------------------------------------------------------------ escaping
EVIL = '<script>alert(1)</script>"><img src=x onerror=alert(2)>'


def evil_pages():
    sections = [
        {"id": "navbar", "type": "navbar", "variant": "a", "content": {"brand": EVIL, "links": [{"label": EVIL, "href": "#contact"}], "cta": None}},
        {"id": "hero", "type": "hero", "variant": "a", "content": {"heading": EVIL, "subheading": EVIL, "cta_primary": {"label": "Go", "href": "https://example.com/?a=1&b=2"}, "cta_secondary": None, "image_url": None}},
        {"id": "faq", "type": "faq", "variant": "a", "content": {"heading": "Q", "items": [{"question": EVIL, "answer": EVIL}]}},
        {"id": "contact", "type": "contact", "variant": "a", "content": {"heading": "C", "text": EVIL, "email": 'a"b@x.com', "phone": "+1 (555) 000-0000", "address": EVIL, "whatsapp": ""}},
    ]
    return [(EVIL[:40], "home", {"sections": sections})]


def test_html_export_escapes_all_user_text():
    result = build_export("html", EVIL, EVIL, None, evil_pages())
    doc = result.files["index.html"].decode()
    assert "<script>alert" not in doc and "<img src=x" not in doc
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in doc
    assert 'onerror=alert(2)>' not in doc.replace("&gt;", "")  # only ever appears escaped
    assert "&quot;" in doc
    assert "<script>alert" not in result.files["README.md"].decode()
    # the only <script> tag is our own external file
    assert re.findall(r"<script[^>]*>", doc) == ['<script src="js/script.js" defer>']


def test_html_export_does_not_let_text_break_out_of_attributes():
    doc = build_export("html", "x", "", None, evil_pages()).files["index.html"].decode()
    for tag in re.findall(r"<[a-z][^>]*>", doc):
        assert " onerror=" not in tag and " onclick=" not in tag


def test_react_site_json_is_data_only():
    result = build_export("react", "x", "", None, evil_pages())
    site = json.loads(result.files["src/data/site.json"])
    assert site["pages"][0]["sections"][0]["content"]["brand"] == EVIL  # kept as data, escaped by React
    assert {s["type"] for s in site["pages"][0]["sections"]} <= {"navbar", "hero", "faq", "contact"}


# -------------------------------------------------------------------------- links
def two_pages(href):
    nav = {"id": "navbar", "type": "navbar", "variant": "a", "content": {"brand": "B", "links": [{"label": "L", "href": href}], "cta": None}}
    return [("Home", "home", {"sections": [nav]}), ("Menu", "menu", {"sections": [{**nav, "id": "navbar"}]})]


def test_page_links_become_file_links():
    doc = build_export("html", "x", "", None, two_pages("page:menu")).files["index.html"].decode()
    assert 'href="menu.html"' in doc


def test_path_links_to_pages_work_and_unknown_ones_are_inert_with_a_warning():
    ok = build_export("html", "x", "", None, two_pages("/menu"))
    assert 'href="menu.html"' in ok.files["index.html"].decode() and not ok.warnings
    bad = build_export("html", "x", "", None, two_pages("/nowhere"))
    assert 'href="#"' in bad.files["index.html"].decode()
    assert any("nowhere" in w for w in bad.warnings)
    missing = build_export("html", "x", "", None, two_pages("page:ghost"))
    assert any("does not exist" in w for w in missing.warnings)


def test_external_links_open_safely():
    doc = build_export("html", "x", "", None, two_pages("https://example.com")).files["index.html"].decode()
    assert 'target="_blank" rel="noopener noreferrer"' in doc


def test_asset_images_warn_and_use_a_placeholder():
    hero = {"id": "hero", "type": "hero", "variant": "a", "content": {"heading": "H", "subheading": "S", "cta_primary": None, "cta_secondary": None, "image_url": "/assets/pic.png"}}
    r = build_export("html", "x", "", None, [("Home", "home", {"sections": [hero]})])
    assert "/assets/pic.png" not in r.files["index.html"].decode()
    assert any("/assets/" in w for w in r.warnings)


# -------------------------------------------------------------------- path safety
@pytest.mark.parametrize(
    "bad",
    ["../x", "a/../../x", "/etc/passwd", "C:/x", "c:\\x", "a\\b", "a/./b", "", "a//b", "dir/", "nul.txt", "a\x00b", "x" * 300, " lead", "trail.", "a/CON"],
)
def test_unsafe_archive_paths_are_rejected(bad):
    with pytest.raises(ExportError):
        safe_archive_path(bad)


@pytest.mark.parametrize("good", ["index.html", "css/styles.css", "src/components/site/ui.tsx", ".gitignore"])
def test_normal_archive_paths_are_accepted(good):
    assert safe_archive_path(good) == good


def test_building_a_zip_refuses_unsafe_names():
    r = ExportResult("html", "site", {"../evil.txt": b"x"})
    with pytest.raises(ExportError):
        r.to_zip()
    with pytest.raises(ExportError):
        ExportResult("html", "../site", {"a.txt": b"x"}).to_zip()
    with pytest.raises(ExportError):
        ExportResult("html", "site", {"A.txt": b"x", "a.txt": b"y"}).to_zip()


def test_a_malicious_page_slug_cannot_reach_the_exporter():
    with pytest.raises(ExportError):
        build_export("html", "x", "", None, [("Home", "../../evil", {"sections": []})])


def test_package_names_are_safe():
    assert package_slug("../../Evil Name!!") == "evil-name"
    assert package_slug("###") == "website"
    assert package_slug("Café ☕") == "caf"


def test_empty_site_is_refused():
    with pytest.raises(ExportError):
        build_spec({}, [])
    with pytest.raises(ExportError):
        build_export("html", "x", "", None, [("Home", "home", {"sections": []})])


def test_invalid_stored_content_is_refused_not_exported():
    with pytest.raises(ExportError):
        build_export("html", "x", "", None, [("Home", "home", {"sections": [{"id": "a", "type": "hero", "variant": "z", "content": {"heading": "x"}}]})])


def test_react_export_contains_a_runnable_project_layout():
    t = TEMPLATES[0]
    r = export_template(t, "react")
    for needed in ["package.json", "index.html", "vite.config.ts", "tsconfig.json", "tailwind.config.js", "postcss.config.js", "src/main.tsx", "src/App.tsx", "src/index.css", "src/data/site.json", "src/components/site/SiteRenderer.tsx", "src/lib/siteSpec.ts", "README.md"]:
        assert needed in r.files, needed
    pkg = json.loads(r.files["package.json"])
    assert pkg["scripts"]["dev"] == "vite" and "react" in pkg["dependencies"]


FRONTEND = Path(__file__).resolve().parents[2] / "frontend" / "src"


@pytest.mark.skipif(not FRONTEND.exists(), reason="frontend sources not present")
def test_react_template_is_in_sync_with_the_editor_components():
    """If this fails run: python scripts/sync_react_template.py"""
    from scripts.sync_react_template import DEST, FILES

    for rel in FILES:
        assert (DEST / rel).read_bytes() == (FRONTEND / rel).read_bytes(), f"{rel} is out of date"


# ----------------------------------------------------------------------------- API
def project_with_site(client, template=TEMPLATES[0]):
    register(client)
    pid = client.post(f"/api/templates/{template.id}/use", json={}).json()["id"]
    return pid


def test_export_requires_login(client):
    assert client.get("/api/export/1").status_code == 401
    assert client.get("/api/export/1/summary").status_code == 401


def test_export_of_unknown_or_foreign_project_is_404(client):
    pid = project_with_site(client)
    client.post("/api/auth/logout")
    register(client, email="eve@example.com")
    assert client.get(f"/api/export/{pid}").status_code == 404
    assert client.get(f"/api/export/{pid}/summary").status_code == 404
    assert client.get("/api/export/99999").status_code == 404


def test_empty_project_cannot_be_exported(client):
    register(client)
    pid = make_project(client).json()["id"]
    r = client.get(f"/api/export/{pid}")
    assert r.status_code == 409 and "Nothing to export" in r.json()["detail"]


def test_download_html_and_react_zips(client):
    pid = project_with_site(client)
    for fmt, marker in (("html", "index.html"), ("react", "src/data/site.json")):
        r = client.get(f"/api/export/{pid}", params={"format": fmt})
        assert r.status_code == 200
        assert r.headers["content-type"] == "application/zip"
        assert 'attachment; filename="' in r.headers["content-disposition"]
        assert r.headers["content-disposition"].endswith('.zip"')
        assert r.headers["x-content-type-options"] == "nosniff"
        with zipfile.ZipFile(io.BytesIO(r.content)) as zf:
            assert any(n.endswith("/" + marker) for n in zf.namelist())


def test_default_format_is_html_and_unknown_formats_are_rejected(client):
    pid = project_with_site(client)
    assert client.get(f"/api/export/{pid}").status_code == 200
    assert client.get(f"/api/export/{pid}", params={"format": "exe"}).status_code == 422


def test_summary_lists_files_pages_and_size(client):
    pid = project_with_site(client)
    body = client.get(f"/api/export/{pid}/summary", params={"format": "html"}).json()
    assert body["format"] == "html" and body["size_bytes"] > 1000
    assert "index.html" in body["files"] and "css/styles.css" in body["files"]
    assert body["pages"][0]["file"] == "index.html"
    assert body["warnings"] == [] and body["archive_name"].endswith(".zip")


def test_export_does_not_change_the_project(client):
    pid = project_with_site(client)
    before = client.get(f"/api/projects/{pid}").json()
    client.get(f"/api/export/{pid}")
    assert client.get(f"/api/projects/{pid}").json() == before


def test_export_is_rate_limited(client):
    from app.core.rate_limit import export_limiter

    pid = project_with_site(client)
    export_limiter.max_attempts = 3
    try:
        codes = [client.get(f"/api/export/{pid}/summary").status_code for _ in range(5)]
    finally:
        export_limiter.max_attempts = 30
    assert codes[:3] == [200, 200, 200] and codes[-1] == 429
