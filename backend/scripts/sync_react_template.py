"""Copy the renderer files from the frontend into the React export template.

The exported React project uses the very same components as the editor preview, so a site
looks the same in both. Run this after changing anything under frontend/src/components/site
or frontend/src/lib/siteSpec.ts:

    python scripts/sync_react_template.py
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "frontend" / "src"
DEST = ROOT / "backend" / "app" / "export" / "react_template" / "src"

FILES = [
    "lib/siteSpec.ts",
    "components/site/SiteContext.tsx",
    "components/site/ui.tsx",
    "components/site/SiteRenderer.tsx",
    *[f"components/site/sections/{n}.tsx" for n in (
        "About", "Contact", "Cta", "Faq", "Features", "Footer", "Hero", "ImageGallery",
        "Navbar", "Pricing", "ProductGallery", "Services", "Testimonials")],
]

if __name__ == "__main__":
    for rel in FILES:
        target = DEST / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes((SRC / rel).read_bytes())
    css = (SRC / "index.css").read_text(encoding="utf-8")
    marker = "/* ---- Generated website styling"
    (DEST.parent / "wg-styles.css").write_text(css[css.index(marker):], encoding="utf-8")
    print(f"copied {len(FILES)} files to {DEST}")
