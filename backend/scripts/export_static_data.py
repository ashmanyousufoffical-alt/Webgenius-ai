"""Write the data files the browser-only ("static") edition needs.

The static edition runs without a server, so everything the backend normally provides from Python
(templates, export styles, icons, the React project files) is written out once as JSON.

    python scripts/export_static_data.py

Run it again after changing templates or anything under app/export.
"""

import json
from pathlib import Path

from app.export.icons import ICONS
from app.schemas.template import TemplateOut, TemplatePageOut
from app.site_templates import TEMPLATES

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend" / "src" / "static" / "data"
EXPORT = ROOT / "backend" / "app" / "export"


def dump(name: str, data) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, indent=1, sort_keys=False) + "\n", encoding="utf-8")


def main() -> None:
    templates = [
        TemplateOut(
            id=t.id, name=t.name, category=t.category, description=t.description,
            business_type=t.business_type, tags=t.tags, notes=t.notes, theme=t.spec.theme.model_dump(mode="json"),
            pages=[
                TemplatePageOut(title=p.title, slug=p.slug, sections=[s.model_dump(mode="json") for s in p.sections])
                for p in t.spec.pages
            ],
        ).model_dump(mode="json")
        for t in TEMPLATES
    ]
    dump("templates.json", templates)
    dump("exportAssets.json", {
        "styles_css": (EXPORT / "static" / "styles.css").read_text(encoding="utf-8"),
        "script_js": (EXPORT / "static" / "script.js").read_text(encoding="utf-8"),
        "icons": ICONS,
    })
    react = {}
    for path in sorted((EXPORT / "react_template" / "src").rglob("*")):
        if path.is_file():
            react["src/" + path.relative_to(EXPORT / "react_template" / "src").as_posix()] = path.read_text(encoding="utf-8")
    react["src/index-wg.css"] = (EXPORT / "react_template" / "wg-styles.css").read_text(encoding="utf-8")
    dump("reactTemplate.json", react)
    print(f"wrote {len(templates)} templates, {len(ICONS)} icons, {len(react)} react files to {OUT}")


if __name__ == "__main__":
    main()


def _write_react_config() -> None:
    """Fixed texts of the React export (so the TypeScript port cannot drift by typos)."""
    import json as _json

    from app.export import exporter as ex

    data = {
        "package_json": ex._PACKAGE_JSON,
        "tsconfig": ex._TSCONFIG,
        "vite_config": ex._VITE_CONFIG,
        "tailwind": ex._TAILWIND,
        "postcss": ex._POSTCSS,
        "main": ex._MAIN,
        "app": ex._APP,
    }
    out = Path(__file__).resolve().parents[2] / "frontend" / "src" / "static" / "data" / "reactConfig.json"
    out.write_text(_json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("wrote react config")


_write_react_config()
