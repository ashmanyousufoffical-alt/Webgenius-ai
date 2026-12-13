"""Website copy ("text deck"), fallback text, and color helpers.

The AI is only asked for a small CopyDeck of text. The builder turns it into a full site.
That keeps small local models reliable: bad or missing fields fall back to default text
instead of breaking the whole site.
"""

import re
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, TypeAdapter, ValidationError

from app.ai.errors import AIInvalidResponse
from app.schemas.ai import GenerationInput

_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _trunc(n: int):
    return BeforeValidator(lambda v: v.strip()[:n] if isinstance(v, str) else v)


T40 = Annotated[str, _trunc(40)]
T120 = Annotated[str, _trunc(120)]
T400 = Annotated[str, _trunc(400)]
T1200 = Annotated[str, _trunc(1200)]


class CopyItem(BaseModel):
    title: T120
    text: T400 = ""


class CopyProduct(BaseModel):
    name: T120
    description: T400 = ""
    price: T40 = ""


class CopyFaq(BaseModel):
    question: T120
    answer: T400 = ""


class CopyDeck(BaseModel):
    primary_color: str | None = None
    background_color: str | None = None
    tagline: str
    subtitle: str
    about: str
    cta_text: str
    items: list[CopyItem]
    products: list[CopyProduct]
    faqs: list[CopyFaq]


# --- Fallback text ------------------------------------------------------------------------

_BASE: dict[str, Any] = {
    "tagline": "Welcome to {name}",
    "subtitle": "We help our customers with friendly, reliable service and careful attention to detail.",
    "about": (
        "{name} was started with a simple goal: to do great work and treat every customer well. "
        "Tell your story here: who you are, what you care about, and what makes you different."
    ),
    "cta_text": "Get in touch",
    "items": [
        ("Quality you can trust", "We take pride in every detail of what we deliver."),
        ("Friendly support", "Real people who answer your questions quickly."),
        ("Fair and transparent", "Clear pricing with no surprises."),
    ],
    "products": [
        ("Featured item one", "A short description of this product or offer."),
        ("Featured item two", "A short description of this product or offer."),
        ("Featured item three", "A short description of this product or offer."),
    ],
    "faqs": [
        ("How can I get in touch?", "Use the contact details below and we will reply as soon as we can."),
        ("Where are you based?", "Add your location and opening hours in the contact section."),
    ],
}

_TYPES: dict[str, dict[str, Any]] = {
    "bakery": {
        "tagline": "Fresh bread and pastries, baked every morning",
        "subtitle": "{name} bakes with care, using simple ingredients and recipes made from scratch.",
        "about": (
            "{name} is a small bakery where every loaf and pastry is made by hand each morning. "
            "We love simple ingredients, slow fermentation and sharing something warm with our neighbours."
        ),
        "cta_text": "Order now",
        "items": [
            ("Baked fresh daily", "Everything leaves the oven the same morning you enjoy it."),
            ("Honest ingredients", "Real butter, real flour and no shortcuts."),
            ("Made for celebrations", "Custom cakes and boxes for birthdays and gatherings."),
        ],
        "products": [
            ("Sourdough loaf", "Crusty outside, soft inside."),
            ("Butter croissant", "Flaky layers baked golden."),
            ("Celebration cake", "Made to order for your occasion."),
        ],
        "faqs": [
            ("Can I order a custom cake?", "Yes. Message us a few days ahead with your date and ideas."),
            ("Do you offer delivery?", "Ask us about delivery and pickup options in your area."),
        ],
    },
    "restaurant": {
        "tagline": "Good food, good company",
        "subtitle": "{name} serves honest, flavourful dishes made with fresh ingredients.",
        "about": (
            "At {name} we cook food we are proud of and serve it in a welcoming room. "
            "Come hungry, bring friends, and stay a while."
        ),
        "cta_text": "Book a table",
        "items": [
            ("Fresh ingredients", "Seasonal produce prepared the day it arrives."),
            ("Warm atmosphere", "A relaxed place for family dinners and nights out."),
            ("Catering and events", "Let us feed your next gathering."),
        ],
        "products": [
            ("House special", "Our most loved dish."),
            ("Chef's seasonal plate", "Changes with the best ingredients of the week."),
            ("Sweet finish", "A dessert to end the meal."),
        ],
        "faqs": [
            ("Do I need to book?", "Booking is recommended for evenings and weekends."),
            ("Do you cater for dietary needs?", "Tell us about allergies and we will help you choose."),
        ],
    },
    "portfolio": {
        "tagline": "Thoughtful work, carefully made",
        "subtitle": "A selection of projects by {name}.",
        "about": (
            "I am {name}. I turn ideas into clear, well-made work. "
            "Here you can see what I do, how I work and how to start a project together."
        ),
        "cta_text": "Work with me",
        "items": [
            ("Clear process", "From first conversation to final delivery, you know what happens next."),
            ("Attention to detail", "Small decisions add up to work that feels right."),
            ("Reliable delivery", "Honest timelines and regular updates."),
        ],
        "products": [
            ("Project one", "A short description of this project and your role."),
            ("Project two", "A short description of this project and your role."),
            ("Project three", "A short description of this project and your role."),
        ],
        "faqs": [
            ("What do you work on?", "Describe the kinds of projects you take on."),
            ("How do we start?", "Send a message with a few details and I will reply soon."),
        ],
    },
    "agency": {
        "tagline": "We help brands grow with ideas that work",
        "subtitle": "{name} is a team of strategists, designers and developers.",
        "about": (
            "{name} partners with ambitious teams to plan, design and launch work that moves the needle. "
            "We keep things simple, collaborative and focused on results."
        ),
        "cta_text": "Start a project",
        "items": [
            ("Strategy", "Clear goals and a plan to reach them."),
            ("Design", "Brand and digital experiences people remember."),
            ("Development", "Fast, dependable websites and apps."),
        ],
        "products": [
            ("Case study one", "What we did and what changed for the client."),
            ("Case study two", "What we did and what changed for the client."),
            ("Case study three", "What we did and what changed for the client."),
        ],
        "faqs": [
            ("How do projects start?", "With a short call to understand your goals."),
            ("How long does a project take?", "It depends on scope. We share a timeline up front."),
        ],
    },
    "ecommerce": {
        "tagline": "Products you will love, delivered to your door",
        "subtitle": "Shop the {name} collection, chosen with care.",
        "about": (
            "{name} started from a love of good products and a wish to make buying them easy. "
            "We choose every item carefully and stand behind it."
        ),
        "cta_text": "Shop now",
        "items": [
            ("Fast delivery", "Quick dispatch and tracked shipping."),
            ("Easy returns", "Changed your mind? We will make it right."),
            ("Secure checkout", "Pay with confidence."),
        ],
        "products": [
            ("Bestseller", "Our most popular product."),
            ("New arrival", "Just in and ready to ship."),
            ("Customer favourite", "Loved by the people who buy it."),
        ],
        "faqs": [
            ("How long does delivery take?", "Add your delivery times here."),
            ("What is your returns policy?", "Add your returns policy here."),
        ],
    },
    "education": {
        "tagline": "Learn something new, at your own pace",
        "subtitle": "{name} offers clear, practical learning for curious people.",
        "about": (
            "{name} exists to make learning approachable. "
            "Our teachers explain things simply, and our courses focus on skills you can use."
        ),
        "cta_text": "Enrol today",
        "items": [
            ("Experienced teachers", "Learn from people who know the subject well."),
            ("Flexible schedules", "Fit learning around your life."),
            ("Practical projects", "Apply what you learn straight away."),
        ],
        "products": [
            ("Beginner course", "Start from the basics with confidence."),
            ("Intermediate course", "Build on what you know."),
            ("Workshop", "A focused session on one topic."),
        ],
        "faqs": [
            ("Who are the courses for?", "Describe who your learners are."),
            ("How do I enrol?", "Use the contact details below to get started."),
        ],
    },
    "blog": {
        "tagline": "Stories, ideas and notes from {name}",
        "subtitle": "Thoughts on the things I care about, written for curious readers.",
    },
    "personal": {
        "tagline": "Hi, I am {name}",
        "subtitle": "A little about me and the things I am working on.",
        "cta_text": "Say hello",
    },
}

_TYPE_COLORS = {
    "bakery": "#b45309",
    "restaurant": "#b91c1c",
    "portfolio": "#0f766e",
    "agency": "#6d28d9",
    "ecommerce": "#be185d",
    "education": "#1d4ed8",
}

COLOR_WORDS = {
    "purple": "#6d28d9", "violet": "#7c3aed", "lavender": "#8b5cf6", "indigo": "#4338ca",
    "blue": "#2563eb", "navy": "#1e3a8a", "sky": "#0369a1", "teal": "#0f766e",
    "green": "#15803d", "emerald": "#047857", "olive": "#4d7c0f", "mint": "#047857",
    "yellow": "#a16207", "gold": "#a16207", "orange": "#c2410c", "red": "#b91c1c",
    "maroon": "#9f1239", "pink": "#be185d", "rose": "#be123c", "brown": "#92400e",
    "black": "#111827", "gray": "#475569", "grey": "#475569",
    "white": "#ffffff", "cream": "#fbf6ee", "beige": "#f5ecd9", "ivory": "#fffbeb",
}
_LIGHT_WORDS = {"white", "cream", "beige", "ivory"}


def _luminance(hex_color: str) -> float:
    def channel(i: int) -> float:
        c = int(hex_color[i : i + 2], 16) / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)


def contrast_ratio(a: str, b: str) -> float:
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def ensure_contrast(color: str, against: str = "#ffffff", minimum: float = 4.5) -> str:
    """Darken `color` until text of `against` colour is readable on it."""
    color = color.lower()
    for _ in range(30):
        if contrast_ratio(color, against) >= minimum:
            return color
        r, g, b = (int(color[i : i + 2], 16) for i in (1, 3, 5))
        color = "#{:02x}{:02x}{:02x}".format(int(r * 0.9), int(g * 0.9), int(b * 0.9))
    return color


def parse_colors(text: str) -> tuple[str | None, str | None]:
    """Pull (primary, background) out of free text like 'purple and cream'."""
    found: list[str] = []
    for word in re.findall(r"[a-z]+", text.lower()):
        if word in COLOR_WORDS and word not in found:
            found.append(word)
    primary = next((w for w in found if w not in _LIGHT_WORDS), None)
    background = next((w for w in found if w in _LIGHT_WORDS), None)
    return (
        COLOR_WORDS[primary] if primary else None,
        COLOR_WORDS[background] if background else None,
    )


def default_primary(business_type: str) -> str:
    return _TYPE_COLORS.get(business_type, "#6d28d9")


def fallback_deck(req: GenerationInput) -> CopyDeck:
    data = {**_BASE, **_TYPES.get(req.business_type, {})}
    fmt = lambda s: s.format(name=req.business_name)  # noqa: E731 - tiny local helper
    return CopyDeck(
        tagline=fmt(data["tagline"])[:120],
        subtitle=fmt(data["subtitle"]),
        about=fmt(data["about"]),
        cta_text=data["cta_text"],
        items=[CopyItem(title=t, text=x) for t, x in data["items"]],
        products=[CopyProduct(name=n, description=d) for n, d in data["products"]],
        faqs=[CopyFaq(question=q, answer=a) for q, a in data["faqs"]],
    )


# --- Lenient parsing of AI output ----------------------------------------------------------

_TEXT_FIELDS = {"tagline": 120, "subtitle": 400, "about": 1200, "cta_text": 40}
_LIST_FIELDS: dict[str, tuple[type[BaseModel], int]] = {
    "items": (CopyItem, 6),
    "products": (CopyProduct, 6),
    "faqs": (CopyFaq, 6),
}
_str_adapter = TypeAdapter(str)


def parse_copy_lenient(raw: object, fallback: CopyDeck) -> tuple[CopyDeck, list[str]]:
    """Build a CopyDeck from AI output, replacing anything unusable with fallback text."""
    if not isinstance(raw, dict):
        raise AIInvalidResponse("The AI answered, but not with a JSON object.")

    warnings: list[str] = []
    out: dict[str, Any] = {}

    for name, limit in _TEXT_FIELDS.items():
        value = raw.get(name)
        if isinstance(value, str) and value.strip():
            out[name] = value.strip()[:limit]
        else:
            out[name] = getattr(fallback, name)
            warnings.append(f"The AI did not provide usable '{name}' text, so default text was used.")

    for name, (model, cap) in _LIST_FIELDS.items():
        good: list[BaseModel] = []
        entries = raw.get(name)
        for entry in entries if isinstance(entries, list) else []:
            try:
                good.append(model.model_validate(entry))
            except ValidationError:
                continue
        if good:
            out[name] = good[:cap]
        else:
            out[name] = getattr(fallback, name)
            warnings.append(f"The AI did not provide usable '{name}', so default text was used.")

    for name in ("primary_color", "background_color"):
        value = raw.get(name)
        out[name] = value.lower() if isinstance(value, str) and _HEX.match(value) else None

    return CopyDeck(**out), warnings
