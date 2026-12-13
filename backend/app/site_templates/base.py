"""Building blocks for the built-in template library.

Templates are plain data that is validated against the same `WebsiteSpec` as AI output, so a
template can never contain anything the renderer or editor would not accept. Their wording is
deliberately generic: names, prices, reviews and contact details are placeholders to replace,
never made-up facts about a real business.
"""

from dataclasses import dataclass, field
from functools import cached_property
from typing import Any

from app.ai.spec import WebsiteSpec


def L(label: str, href: str = "#") -> dict[str, str]:
    """A link or button."""
    return {"label": label, "href": href}


def sec(
    type_: str,
    variant: str = "a",
    *,
    align: str = "left",
    pad: str = "md",
    bg: str | None = None,
    fg: str | None = None,
    **content: Any,
) -> dict[str, Any]:
    style: dict[str, Any] = {"padding_y": pad, "align": align}
    if bg:
        style["background_color"] = bg
    if fg:
        style["text_color"] = fg
    return {"type": type_, "variant": variant, "style": style, "content": content}


def page(title: str, slug: str, *sections: dict[str, Any]) -> dict[str, Any]:
    """Give every section a stable id: its type (`contact`), or `contact-2` for a repeat."""
    seen: dict[str, int] = {}
    out = []
    for s in sections:
        base = s["type"].replace("_", "-")
        seen[base] = seen.get(base, 0) + 1
        out.append({**s, "id": base if seen[base] == 1 else f"{base}-{seen[base]}"})
    return {"title": title, "slug": slug, "sections": out}


@dataclass(frozen=True)
class SiteTemplate:
    id: str
    name: str
    category: str
    description: str
    business_type: str
    theme: dict[str, str]
    pages: list[dict[str, Any]]
    tags: list[str] = field(default_factory=list)
    # What the person must replace before publishing. Shown on the template page.
    notes: list[str] = field(default_factory=list)

    @cached_property
    def spec(self) -> WebsiteSpec:
        """Validated (and default-filled) site. Raises if the template is malformed."""
        return WebsiteSpec.model_validate({"theme": self.theme, "pages": self.pages})
