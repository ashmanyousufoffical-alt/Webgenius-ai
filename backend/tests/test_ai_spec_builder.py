import pytest
from pydantic import ValidationError

from app.ai.builder import build_site, slugify
from app.ai.copy import (
    contrast_ratio,
    ensure_contrast,
    fallback_deck,
    parse_colors,
    parse_copy_lenient,
)
from app.ai.errors import AIInvalidResponse
from app.ai.spec import WebsiteSpec, parse_section
from app.schemas.ai import GenerationInput

PROMPT = (
    "Create a modern bakery website with a purple and cream color palette, a hero section, "
    "product gallery, about section, testimonials, contact information, and WhatsApp ordering."
)


def make_req(**overrides) -> GenerationInput:
    data = {
        "business_name": "Sweet Crumb",
        "business_type": "bakery",
        "description": PROMPT,
        "colors": "purple and cream",
    }
    return GenerationInput(**{**data, **overrides})


# --- spec ---------------------------------------------------------------------------------


@pytest.mark.parametrize(
    "href",
    ["javascript:alert(1)", "data:text/html,hi", "//evil.example", "ftp://x.test", "vbscript:x", "<b>"],
)
def test_unsafe_links_are_rejected(href):
    section = {"id": "hero-1", "type": "hero", "content": {"heading": "Hi", "cta_primary": {"label": "Go", "href": href}}}
    with pytest.raises(ValidationError):
        parse_section(section)


@pytest.mark.parametrize(
    "href", ["#contact-1", "/about", "page:about", "https://example.com/x?y=1", "mailto:a@b.co", "tel:+92 300 1234567"]
)
def test_normal_links_are_accepted(href):
    parse_section({"id": "hero-1", "type": "hero", "content": {"heading": "Hi", "cta_primary": {"label": "Go", "href": href}}})


def test_bad_colors_and_images_rejected():
    with pytest.raises(ValidationError):
        parse_section({"id": "a-1", "type": "about", "content": {"heading": "x"}, "style": {"background_color": "red"}})
    for url in ["http://insecure.test/a.png", "javascript:x", "/assets/../secret.png", "/etc/passwd"]:
        with pytest.raises(ValidationError):
            parse_section({"id": "a-1", "type": "about", "content": {"heading": "x", "image_url": url}})
    parse_section({"id": "a-1", "type": "about", "content": {"heading": "x", "image_url": "https://cdn.test/a.png"}})
    parse_section({"id": "a-1", "type": "about", "content": {"heading": "x", "image_url": "/assets/a.png"}})


def test_unknown_section_type_and_bad_id_rejected():
    with pytest.raises(ValidationError):
        parse_section({"id": "x-1", "type": "script", "content": {}})
    with pytest.raises(ValidationError):
        parse_section({"id": "Bad Id!", "type": "about", "content": {"heading": "x"}})


def test_duplicate_ids_and_slugs_rejected():
    about = {"id": "about-1", "type": "about", "content": {"heading": "x"}}
    with pytest.raises(ValidationError):
        WebsiteSpec.model_validate({"pages": [{"title": "Home", "slug": "home", "sections": [about, about]}]})
    with pytest.raises(ValidationError):
        WebsiteSpec.model_validate(
            {"pages": [{"title": "A", "slug": "a", "sections": []}, {"title": "B", "slug": "a", "sections": []}]}
        )


# --- colors -------------------------------------------------------------------------------


def test_parse_colors():
    assert parse_colors("purple and cream") == ("#6d28d9", "#fbf6ee")
    assert parse_colors("Cream, then Purple") == ("#6d28d9", "#fbf6ee")
    assert parse_colors("something warm") == (None, None)


def test_ensure_contrast_darkens_light_colors():
    assert contrast_ratio("#ffffff", "#000000") == pytest.approx(21, rel=0.01)
    assert contrast_ratio("#eab308", "#ffffff") < 4.5
    fixed = ensure_contrast("#eab308")
    assert contrast_ratio(fixed, "#ffffff") >= 4.5
    assert ensure_contrast("#1e3a8a") == "#1e3a8a"  # already fine, unchanged


# --- builder ------------------------------------------------------------------------------


def test_example_prompt_builds_valid_site():
    spec, warnings = build_site(make_req(pages=["Home", "About", "Contact"]), fallback_deck(make_req()))
    assert spec.theme.primary == "#6d28d9" and spec.theme.background == "#fbf6ee"
    assert [p.slug for p in spec.pages] == ["home", "about", "contact"]
    home_types = [s.type for s in spec.pages[0].sections]
    assert home_types == ["navbar", "hero", "about", "product_gallery", "testimonials", "contact", "footer"]
    # multi-page navigation uses internal page references
    nav = spec.pages[0].sections[0].content
    assert [l.href for l in nav.links] == ["page:home", "page:about", "page:contact"]
    # WhatsApp mentioned: hero button says so and points at the contact section, no number invented
    hero = spec.pages[0].sections[1].content
    assert hero.cta_primary.label == "Order on WhatsApp" and hero.cta_primary.href == "#contact-1"
    contact = next(s for s in spec.pages[0].sections if s.type == "contact").content
    assert contact.whatsapp == "" and contact.phone == "" and contact.email == ""
    assert any("WhatsApp number" in w for w in warnings)
    assert any("Testimonials are placeholders" in w for w in warnings)


def test_single_page_nav_uses_anchors_that_exist():
    spec, _ = build_site(make_req(), fallback_deck(make_req()))
    ids = {s.id for s in spec.pages[0].sections}
    for link in spec.pages[0].sections[0].content.links:
        assert link.href.startswith("#") and link.href[1:] in ids


def test_requested_sections_are_respected_and_ordered():
    req = make_req(sections=["faq", "pricing", "hero"], description="A small education site for learners")
    spec, _ = build_site(req, fallback_deck(req))
    types = [s.type for s in spec.pages[0].sections]
    assert types == ["navbar", "hero", "pricing", "faq", "footer"]


@pytest.mark.parametrize("kind", ["bakery", "restaurant", "portfolio", "agency", "ecommerce", "education", "business", "blog", "personal", "other"])
def test_every_business_type_builds(kind):
    req = make_req(business_type=kind, colors="")
    spec, _ = build_site(req, fallback_deck(req))
    assert len(spec.pages[0].sections) >= 4


def test_pages_edge_cases():
    # Home is added, duplicates and a second Home are dropped, non-latin titles stay distinct
    req = make_req(pages=["About", "about", "Home", "اردو", "فارسی"])
    spec, _ = build_site(req, fallback_deck(req))
    slugs = [p.slug for p in spec.pages]
    assert slugs == ["home", "about", "page", "page-2"]
    assert [p.title for p in spec.pages][:2] == ["Home", "About"]
    assert slugify("!!!") == "page"


def test_long_names_still_validate():
    req = make_req(business_name="N" * 100)
    spec, _ = build_site(req, fallback_deck(req))
    assert spec.pages[0].sections[0].content.brand == "N" * 100


def test_user_colors_override_ai_colors_and_contrast_is_enforced():
    req = make_req(colors="yellow")
    deck = fallback_deck(req).model_copy(update={"primary_color": "#112233"})
    spec, _ = build_site(req, deck)
    assert spec.theme.primary != "#112233"
    assert contrast_ratio(spec.theme.primary, "#ffffff") >= 4.5

    spec, _ = build_site(make_req(colors=""), deck)  # no user colors: AI suggestion is used
    assert spec.theme.primary == "#112233"


# --- lenient parsing of AI output ---------------------------------------------------------


def test_lenient_parse_uses_fallback_for_bad_fields():
    fb = fallback_deck(make_req())
    raw = {
        "tagline": "  Warm bread  ",
        "subtitle": 42,
        "about": "x" * 5000,
        "items": [{"title": "Good"}, {"nope": 1}, "junk"],
        "products": "not a list",
        "faqs": [],
        "primary_color": "purple",
        "background_color": "#FFF7ED",
    }
    deck, warnings = parse_copy_lenient(raw, fb)
    assert deck.tagline == "Warm bread"
    assert deck.subtitle == fb.subtitle
    assert len(deck.about) == 1200
    assert [i.title for i in deck.items] == ["Good"]
    assert deck.products == fb.products and deck.faqs == fb.faqs
    assert deck.primary_color is None and deck.background_color == "#fff7ed"
    assert any("'subtitle'" in w for w in warnings) and any("'products'" in w for w in warnings)


def test_lenient_parse_rejects_non_objects():
    with pytest.raises(AIInvalidResponse):
        parse_copy_lenient(["a list"], fallback_deck(make_req()))


def test_html_in_ai_text_stays_plain_text_data():
    """The spec stores text only; escaping is the renderer's job. Make sure nothing is executed or lost."""
    fb = fallback_deck(make_req())
    deck, _ = parse_copy_lenient({"tagline": "<script>alert(1)</script>"}, fb)
    spec, _ = build_site(make_req(), deck)
    assert spec.pages[0].sections[1].content.heading == "<script>alert(1)</script>"


def test_pricing_buttons_point_at_the_contact_section():
    req = make_req(sections=["pricing", "contact"])
    spec, _ = build_site(req, fallback_deck(req))
    pricing = next(s for s in spec.pages[0].sections if s.type == "pricing")
    assert [p.cta_href for p in pricing.content.plans] == ["#contact-1"] * 3
