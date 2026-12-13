"""Turns a request + CopyDeck into a complete, validated WebsiteSpec.

This is plain deterministic code: the layout never depends on what the AI said.
"""

import re
from typing import Any

from app.ai.copy import CopyDeck, ensure_contrast, parse_colors, default_primary
from app.ai.spec import CANONICAL_ORDER, ICON_CYCLE, Theme, WebsiteSpec
from app.schemas.ai import GenerationInput

DEFAULT_SECTIONS: dict[str, list[str]] = {
    "bakery": ["hero", "about", "product_gallery", "testimonials", "contact"],
    "restaurant": ["hero", "about", "product_gallery", "testimonials", "contact"],
    "portfolio": ["hero", "about", "image_gallery", "services", "contact"],
    "agency": ["hero", "services", "about", "testimonials", "cta", "contact"],
    "ecommerce": ["hero", "product_gallery", "features", "testimonials", "faq", "contact"],
    "education": ["hero", "about", "features", "pricing", "faq", "contact"],
    "business": ["hero", "about", "services", "testimonials", "contact"],
    "blog": ["hero", "about", "features", "contact"],
    "personal": ["hero", "about", "services", "contact"],
    "other": ["hero", "about", "features", "contact"],
}

NAV_LABELS = {
    "about": "About",
    "features": "Features",
    "services": "Services",
    "product_gallery": "Products",
    "image_gallery": "Gallery",
    "testimonials": "Reviews",
    "pricing": "Pricing",
    "faq": "FAQ",
    "contact": "Contact",
}

# Extra pages are filled by looking at their title.
_PAGE_RULES: list[tuple[tuple[str, ...], list[str]]] = [
    (("about", "story", "team"), ["about", "testimonials"]),
    (("contact", "reach", "visit"), ["contact"]),
    (("menu", "product", "shop", "store", "catalog", "catalogue"), ["product_gallery"]),
    (("service", "what we do", "offer"), ["services"]),
    (("pricing", "plan", "price"), ["pricing"]),
    (("faq", "question", "help"), ["faq"]),
    (("gallery", "portfolio", "work", "photo"), ["image_gallery"]),
]

_HOME_NAMES = {"home", "homepage", "landing", "index"}


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:60] or "page"


def _page_plan(titles: list[str]) -> list[tuple[str, str]]:
    """[(title, slug)] with Home first, unique slugs, at most 6 pages."""
    cleaned = [t for t in titles if t.strip()]
    if not cleaned or cleaned[0].lower() not in _HOME_NAMES:
        cleaned.insert(0, "Home")
    plan: list[tuple[str, str]] = []
    seen: set[str] = set()
    seen_titles: set[str] = set()
    for i, title in enumerate(cleaned):
        if i > 0 and title.lower() in seen_titles:  # same page asked for twice
            continue
        seen_titles.add(title.lower())
        if i == 0:
            slug = "home"
        else:
            base = slugify(title)
            if base == "home":  # a second "Home" page makes no sense
                continue
            slug, n = base, 2
            while slug in seen:  # e.g. two titles with no latin letters both slugify to "page"
                slug, n = f"{base}-{n}", n + 1
        seen.add(slug)
        plan.append(("Home" if i == 0 else title, slug))
    return plan[:6]


def _extra_page_sections(title: str) -> list[str]:
    low = title.lower()
    for keywords, sections in _PAGE_RULES:
        if any(k in low for k in keywords):
            return sections
    return ["about", "cta"]


class _Ids:
    """Hands out ids like 'hero-1', 'hero-2' within one page."""

    def __init__(self) -> None:
        self.counts: dict[str, int] = {}

    def next(self, section_type: str) -> str:
        self.counts[section_type] = self.counts.get(section_type, 0) + 1
        return f"{section_type}-{self.counts[section_type]}"


def _heading(section_type: str, name: str) -> str:
    return {
        "about": f"About {name}",
        "features": "Why choose us",
        "services": "What we do",
        "product_gallery": "Our favourites",
        "image_gallery": "Gallery",
        "testimonials": "What people say",
        "pricing": "Plans",
        "faq": "Frequently asked questions",
        "contact": "Get in touch",
    }[section_type]


def _build_section(
    section_type: str,
    section_id: str,
    *,
    req: GenerationInput,
    deck: CopyDeck,
    nav_links: list[dict[str, str]],
    contact_ref: str | None,
    wants_whatsapp: bool,
    footer_links: list[dict[str, str]],
    warnings: list[str],
) -> dict[str, Any]:
    name = req.business_name
    content: dict[str, Any]

    if section_type == "navbar":
        content = {"brand": name, "links": nav_links}
        if contact_ref:
            content["cta"] = {"label": deck.cta_text[:60], "href": contact_ref}
    elif section_type == "hero":
        primary_label = "Order on WhatsApp" if wants_whatsapp else deck.cta_text[:60]
        content = {"heading": deck.tagline, "subheading": deck.subtitle}
        if contact_ref:
            content["cta_primary"] = {"label": primary_label, "href": contact_ref}
    elif section_type == "about":
        content = {"heading": _heading("about", name)[:120], "body": deck.about}
    elif section_type == "features":
        content = {
            "heading": _heading("features", name),
            "items": [
                {"title": it.title, "text": it.text, "icon": ICON_CYCLE[i % len(ICON_CYCLE)]}
                for i, it in enumerate(deck.items)
            ],
        }
    elif section_type == "services":
        content = {
            "heading": _heading("services", name),
            "items": [{"title": it.title, "text": it.text} for it in deck.items],
        }
    elif section_type == "product_gallery":
        content = {
            "heading": _heading("product_gallery", name),
            "items": [
                {"name": p.name, "description": p.description, "price": p.price}
                for p in deck.products
            ],
        }
        warnings.append("Product names and descriptions are sample content. Replace them with your own.")
    elif section_type == "image_gallery":
        content = {
            "heading": _heading("image_gallery", name),
            "images": [{"alt": p.name} for p in deck.products] + [{"alt": "Gallery image"}] * 3,
        }
        warnings.append("The gallery has image placeholders. Add your own images in the editor.")
    elif section_type == "testimonials":
        content = {
            "heading": _heading("testimonials", name),
            "items": [
                {
                    "quote": "Replace this with a real quote from one of your customers.",
                    "author": "Sample customer",
                    "role": "Replace before publishing",
                }
                for _ in range(2)
            ],
        }
        warnings.append(
            "Testimonials are placeholders, not real reviews. Replace them with real customer "
            "quotes before publishing."
        )
    elif section_type == "pricing":
        content = {
            "heading": _heading("pricing", name),
            "plans": [
                {**plan, "price": "Contact us", "cta_label": "Get in touch", "cta_href": contact_ref or "#"}
                for plan in (
                    {"name": "Basic", "features": ["Core features", "Email support"]},
                    {
                        "name": "Standard",
                        "features": ["Everything in Basic", "Priority support"],
                        "highlighted": True,
                    },
                    {"name": "Premium", "features": ["Everything in Standard", "Custom options"]},
                )
            ],
        }
        warnings.append("Pricing plans are placeholders. Add your real plans and prices.")
    elif section_type == "faq":
        content = {
            "heading": _heading("faq", name),
            "items": [{"question": f.question, "answer": f.answer} for f in deck.faqs],
        }
    elif section_type == "contact":
        content = {
            "heading": _heading("contact", name),
            "text": "We would love to hear from you.",
        }
        warnings.append(
            "Contact details are empty on purpose. Add your real email, phone and address"
            + (", and your WhatsApp number." if wants_whatsapp else ".")
        )
    elif section_type == "cta":
        content = {
            "heading": f"Ready to work with {name}?"[:120],
            "text": deck.subtitle,
            "button": {"label": deck.cta_text[:60], "href": contact_ref or "#"},
        }
    elif section_type == "footer":
        content = {"brand": name, "text": f"© {name}. All rights reserved.", "links": footer_links}
    else:  # pragma: no cover - guarded by the SectionType literal
        raise ValueError(f"Unknown section type {section_type}")

    section: dict[str, Any] = {"id": section_id, "type": section_type, "content": content}
    if section_type in {"hero", "cta", "footer"}:
        section["style"] = {"align": "center"} if section_type != "footer" else {}
    return section


def build_site(req: GenerationInput, deck: CopyDeck) -> tuple[WebsiteSpec, list[str]]:
    """Returns the validated spec and any notes the user should see."""
    warnings: list[str] = []

    # Colours: what the user asked for wins, then the AI's suggestion, then a sensible default.
    wanted_primary, wanted_bg = parse_colors(req.colors)
    primary = wanted_primary or deck.primary_color or default_primary(req.business_type)
    background = wanted_bg or deck.background_color or "#ffffff"
    theme = Theme(
        primary=ensure_contrast(primary),
        background=background,
        text="#1e293b",
        font="serif" if req.style == "elegant" else "rounded" if req.style == "playful" else "sans",
    )

    pages = _page_plan(req.pages)
    multi_page = len(pages) > 1
    wants_whatsapp = "whatsapp" in f"{req.description} {req.instructions}".lower()

    requested = list(req.sections) or DEFAULT_SECTIONS.get(req.business_type, DEFAULT_SECTIONS["other"])
    if wants_whatsapp and "contact" not in requested:
        requested = [*requested, "contact"]
    home_types = [t for t in CANONICAL_ORDER if t in {*requested, "navbar", "footer"}]

    page_sections: list[tuple[str, str, list[str]]] = []
    for i, (title, slug) in enumerate(pages):
        body = (
            [t for t in home_types if t not in {"navbar", "footer"}]
            if i == 0
            else [t for t in CANONICAL_ORDER if t in _extra_page_sections(title)]
        )
        page_sections.append((title, slug, ["navbar", *body, "footer"]))

    page_dicts: list[dict[str, Any]] = []
    for title, slug, types in page_sections:
        ids = _Ids()
        planned = [(t, ids.next(t)) for t in types]

        if multi_page:
            nav_links = [{"label": t[:60], "href": f"page:{s}"} for t, s in pages][:8]
            footer_links = nav_links
        else:
            nav_links = [
                {"label": NAV_LABELS[t], "href": f"#{sid}"} for t, sid in planned if t in NAV_LABELS
            ][:6]
            footer_links = []

        contact_ref = next((f"#{sid}" for t, sid in planned if t == "contact"), None)
        if contact_ref is None and multi_page:
            contact_page = next((s for t, s in pages if "contact" in t.lower()), None)
            contact_ref = f"page:{contact_page}" if contact_page else None

        sections = [
            _build_section(
                t,
                sid,
                req=req,
                deck=deck,
                nav_links=nav_links,
                contact_ref=contact_ref,
                wants_whatsapp=wants_whatsapp,
                footer_links=footer_links,
                warnings=warnings,
            )
            for t, sid in planned
        ]
        page_dicts.append({"title": title, "slug": slug, "sections": sections})

    spec = WebsiteSpec.model_validate({"theme": theme.model_dump(), "pages": page_dicts})
    return spec, list(dict.fromkeys(warnings))
