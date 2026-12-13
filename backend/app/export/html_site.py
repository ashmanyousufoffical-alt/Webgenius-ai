"""Render a validated website spec as plain, static HTML pages.

The markup and class names mirror the React renderer in the editor so an exported site
looks like the preview. Rules that keep the output safe:

* every piece of text and every attribute value goes through `html.escape`;
* colours are re-checked against a strict hex pattern before they reach a style attribute;
* links are rebuilt from a small set of known shapes (page:, #anchor, http(s), mailto, tel),
  anything else becomes an inert "#" and is reported as a warning;
* nothing the user typed is ever placed in a <script> or an event-handler attribute.

IMPORTANT: class names are written out in full (never glued together from fragments) so
the Tailwind build in frontend/scripts can find them. See docs in the exporter README.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from html import escape as _esc
from urllib.parse import quote

from app.ai.spec import PageSpec, Theme, WebsiteSpec
from app.export.icons import ICONS

_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
_SLUG = re.compile(r"^[a-z0-9-]{1,60}$")

FONTS = {
    "sans": 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    "serif": 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    "mono": 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace',
    "rounded": 'ui-rounded, "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif',
}

PADDING = {
    "sm": "py-8 md:py-10",
    "md": "py-12 md:py-16",
    "lg": "py-16 md:py-28",
}


def esc(value: object) -> str:
    return _esc("" if value is None else str(value), quote=True)


def icon(name: str, css_class: str, style: str = "") -> str:
    svg = ICONS.get(name) or ICONS["sparkles"]
    svg = svg.replace("__C__", esc(css_class))
    if style:
        svg = svg.replace("<svg ", f'<svg style="{esc(style)}" ', 1)
    return svg


def safe_color(value: str, fallback: str) -> str:
    return value.lower() if isinstance(value, str) and _HEX.match(value) else fallback


def page_filenames(pages: list[PageSpec]) -> dict[str, str]:
    """slug -> file name. The home page (or the first page) is index.html."""
    home = next((p.slug for p in pages if p.slug == "home"), pages[0].slug)
    names: dict[str, str] = {}
    used = {"index.html"}
    for p in pages:
        if p.slug == home:
            names[p.slug] = "index.html"
            continue
        base = p.slug if _SLUG.match(p.slug) else "page"
        candidate, n = f"{base}.html", 2
        while candidate in used:
            candidate, n = f"{base}-{n}.html", n + 1
        used.add(candidate)
        names[p.slug] = candidate
    return names


@dataclass
class RenderContext:
    filenames: dict[str, str]
    warnings: list[str] = field(default_factory=list)
    page_title: str = ""

    def warn(self, text: str) -> None:
        if text not in self.warnings:
            self.warnings.append(text)

    # ------------------------------------------------------------------ links
    def link_attrs(self, href: str) -> str:
        """Returns the attribute string for an <a>: href plus target/rel when external."""
        if href.startswith("page:"):
            slug = href[5:]
            if slug in self.filenames:
                return f'href="{esc(self.filenames[slug])}"'
            self.warn(f'A link points to a page that does not exist ("{slug}"); it was made inert.')
            return 'href="#"'
        if href.startswith("#"):
            return f'href="{esc(href)}"'
        if re.match(r"^https?://", href, re.I):
            return f'href="{esc(href)}" target="_blank" rel="noopener noreferrer"'
        if re.match(r"^(mailto:|tel:)", href, re.I):
            return f'href="{esc(href)}"'
        if href.startswith("/") and not href.startswith("//"):
            slug = href.strip("/").split("?")[0].split("#")[0]
            if slug in self.filenames:
                return f'href="{esc(self.filenames[slug])}"'
            self.warn(f'A link to "{href}" does not match any page, so it was made inert.')
            return 'href="#"'
        self.warn("A link with an unsupported address was made inert.")
        return 'href="#"'

    def a(self, href: str, css_class: str, inner: str, extra: str = "") -> str:
        return f'<a {self.link_attrs(href)} class="{esc(css_class)}"{extra}>{inner}</a>'

    # ----------------------------------------------------------------- images
    def img(self, url: str | None, alt: str = "", css_class: str = "") -> str:
        if url and url.startswith("https://"):
            return (
                f'<img src="{esc(url)}" alt="{esc(alt)}" loading="lazy" referrerpolicy="no-referrer" '
                f'class="h-full w-full object-cover {esc(css_class)}">'
            )
        if url:
            self.warn(
                "Some images point to files in /assets/. Uploads are not part of this version, "
                "so those images show a placeholder instead."
            )
        return (
            f'<div aria-hidden="true" class="wg-placeholder flex h-full w-full items-center justify-center {esc(css_class)}">'
            f'{icon("image", "h-8 w-8 opacity-40 wg-primary-text")}</div>'
        )


# ------------------------------------------------------------------------ pieces
def wrap(inner: str, extra: str = "") -> str:
    return f'<div class="mx-auto w-full max-w-6xl px-5 md:px-8 {esc(extra)}">{inner}</div>'


def button(ctx: RenderContext, link, kind: str = "primary") -> str:
    classes = {
        "primary": "wg-btn wg-btn-primary",
        "outline": "wg-btn wg-btn-outline",
        "light": "wg-btn wg-btn-light",
        "ghost-light": "wg-btn wg-btn-ghost-light",
    }[kind]
    return ctx.a(link.href, classes, esc(link.label))


def header(heading: str, sub: str | None, center: bool) -> str:
    box = "mb-8 md:mb-10 max-w-2xl mx-auto text-center" if center else "mb-8 md:mb-10 max-w-2xl"
    out = f'<div class="{box}"><h2 class="font-bold tracking-tight text-3xl md:text-4xl">{esc(heading)}</h2>'
    if sub:
        out += f'<p class="wg-muted mt-3 text-lg">{esc(sub)}</p>'
    return out + "</div>"


def shell(section, inner: str, tag: str = "section", no_padding: bool = False) -> str:
    style = section.style
    css = []
    if style.background_color:
        css.append(f"--wg-bg:{safe_color(style.background_color, '#ffffff')}")
        css.append("background-color:var(--wg-bg)")
    if style.text_color:
        css.append(f"--wg-text:{safe_color(style.text_color, '#1e293b')}")
        css.append("color:var(--wg-text)")
    classes = ("" if no_padding else PADDING[style.padding_y]) + (" text-center" if style.align == "center" else "")
    style_attr = f' style="{esc(";".join(css))}"' if css else ""
    return f'<{tag} id="{esc(section.id)}" class="{esc(classes.strip())}"{style_attr}>{inner}</{tag}>'


# --------------------------------------------------------------------- sections
def r_navbar(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    center, filled = v == "b", v == "c"
    nav_cls = (
        "hidden shrink-0 md:flex items-center gap-6 absolute left-1/2 -translate-x-1/2"
        if center
        else "hidden shrink-0 md:flex items-center gap-6"
    )
    links = "".join(ctx.a(l.href, "whitespace-nowrap text-sm font-medium hover:underline", esc(l.label)) for l in c.links)
    mobile_links = "".join(ctx.a(l.href, "py-1 font-medium", esc(l.label)) for l in c.links)
    cta_kind = "light" if filled else "primary"
    cta = button(ctx, c.cta, cta_kind) if c.cta else ""
    bar = (
        wrap(
            f'<span class="min-w-0 text-xl font-bold tracking-tight">{esc(c.brand)}</span>'
            f'<nav aria-label="Main" class="{nav_cls}">{links}</nav>'
            f'<div class="hidden shrink-0 whitespace-nowrap md:block">{cta}</div>'
            '<button type="button" class="shrink-0 rounded-lg p-2 md:hidden" aria-label="Open menu" '
            'aria-expanded="false" data-wg-menu-button>'
            f'<span data-wg-icon-open>{icon("menu", "h-6 w-6")}</span>'
            f'<span data-wg-icon-close class="hidden">{icon("x", "h-6 w-6")}</span></button>',
            "relative flex items-center justify-between gap-4 py-4",
        )
        + '<div class="hidden" data-wg-menu-panel>'
        + wrap(f"{mobile_links}{cta}", "flex flex-col gap-3 pb-4 md:hidden")
        + "</div>"
    )
    outer = "wg-primary-bg" if filled else "border-b wg-divider"
    return shell(s, f'<div class="{outer}">{bar}</div>', tag="header", no_padding=True)


def r_hero(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    center = s.style.align == "center"

    def buttons(on_dark: bool) -> str:
        row = "mt-8 flex flex-wrap gap-3 justify-center" if (center or v == "b") else "mt-8 flex flex-wrap gap-3"
        out = f'<div class="{row}">'
        if c.cta_primary:
            out += button(ctx, c.cta_primary, "light" if on_dark else "primary")
        if c.cta_secondary:
            out += button(ctx, c.cta_secondary, "ghost-light" if on_dark else "outline")
        return out + "</div>"

    if v == "b":
        body = (
            '<div class="mx-auto max-w-3xl text-center">'
            f'<h1 class="text-4xl font-bold tracking-tight md:text-6xl">{esc(c.heading)}</h1>'
            f'<p class="wg-muted mt-5 text-lg md:text-xl">{esc(c.subheading)}</p>{buttons(False)}</div>'
        )
        if c.image_url:
            body += f'<div class="mt-12 aspect-[16/7] overflow-hidden rounded-2xl">{ctx.img(c.image_url)}</div>'
        return shell(s, wrap(body))
    if v == "c":
        bg = f'<div class="absolute inset-0 opacity-25">{ctx.img(c.image_url)}</div>' if c.image_url else ""
        inner = (
            f'<h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">{esc(c.heading)}</h1>'
            f'<p class="mx-auto mt-5 max-w-2xl text-lg opacity-90 md:text-xl">{esc(c.subheading)}</p>{buttons(True)}'
        )
        return (
            f'<section id="{esc(s.id)}" class="wg-primary-bg relative overflow-hidden">{bg}'
            + wrap(inner, "relative py-20 text-center md:py-32")
            + "</section>"
        )
    left = (
        f'<div><h1 class="text-4xl font-bold tracking-tight md:text-6xl">{esc(c.heading)}</h1>'
        f'<p class="wg-muted mt-5 text-lg md:text-xl">{esc(c.subheading)}</p>{buttons(False)}</div>'
    )
    right = f'<div class="aspect-[4/3] overflow-hidden rounded-2xl">{ctx.img(c.image_url)}</div>'
    return shell(s, wrap(left + right, "grid grid-cols-1 items-center gap-10 md:grid-cols-2"))


def r_about(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    paras = "".join(f"<p>{esc(p)}</p>" for p in re.split(r"\n{2,}", c.body) if p)
    text = (
        f'<div><h2 class="text-3xl font-bold tracking-tight md:text-4xl">{esc(c.heading)}</h2>'
        f'<div class="wg-muted mt-4 space-y-4 text-lg">{paras}</div></div>'
    )
    if v == "c":
        return shell(s, wrap(f'<div class="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">{text}</div>'))
    img = f'<div class="aspect-[4/3] overflow-hidden rounded-2xl">{ctx.img(c.image_url)}</div>'
    body = text + img if v == "b" else img + text
    return shell(s, wrap(body, "grid grid-cols-1 items-center gap-10 md:grid-cols-2"))


def r_features(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    center = s.style.align == "center"
    head = header(c.heading, c.subheading, center)
    if v == "b":
        items = "".join(
            '<li class="flex gap-4 text-left">'
            f'<span class="wg-primary-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">{icon(it.icon, "h-5 w-5")}</span>'
            f'<div><h3 class="text-lg font-semibold">{esc(it.title)}</h3><p class="wg-muted mt-1">{esc(it.text)}</p></div></li>'
            for it in c.items
        )
        return shell(s, wrap(head + f'<ul class="grid grid-cols-1 gap-6 md:grid-cols-2">{items}</ul>'))
    li_cls = "wg-card p-6 text-left" if v == "a" else "wg-soft-bg rounded-2xl p-5 text-left"
    items = "".join(
        f'<li class="{li_cls}">'
        f'<span class="wg-primary-bg mb-4 flex h-11 w-11 items-center justify-center rounded-xl">{icon(it.icon, "h-5 w-5")}</span>'
        f'<h3 class="text-lg font-semibold">{esc(it.title)}</h3><p class="wg-muted mt-2">{esc(it.text)}</p></li>'
        for it in c.items
    )
    grid = (
        "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        if v == "c"
        else "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    )
    return shell(s, wrap(head + f'<ul class="{grid}">{items}</ul>'))


def r_services(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, c.subheading, s.style.align == "center")
    if v == "b":
        items = "".join(
            '<li class="flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:justify-between md:gap-8">'
            f'<div><h3 class="text-lg font-semibold">{esc(it.title)}</h3><p class="wg-muted mt-1">{esc(it.text)}</p></div>'
            + (f'<span class="wg-primary-text shrink-0 font-semibold">{esc(it.price)}</span>' if it.price else "")
            + "</li>"
            for it in c.items
        )
        return shell(s, wrap(head + f'<ul class="divide-y wg-divider border-y wg-divider text-left">{items}</ul>'))
    li_cls = "text-left p-6 wg-card" if v == "a" else "text-left p-6 border-l-4 wg-primary-border wg-soft-bg rounded-r-2xl"
    items = "".join(
        f'<li class="{li_cls}"><h3 class="text-lg font-semibold">{esc(it.title)}</h3><p class="wg-muted mt-2">{esc(it.text)}</p>'
        + (f'<p class="wg-primary-text mt-3 font-semibold">{esc(it.price)}</p>' if it.price else "")
        + "</li>"
        for it in c.items
    )
    grid = "grid grid-cols-1 gap-6 sm:grid-cols-2" if v == "c" else "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    return shell(s, wrap(head + f'<ul class="{grid}">{items}</ul>'))


def r_product_gallery(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, c.subheading, s.style.align == "center")
    cols = {
        "c": "grid grid-cols-1 gap-6 sm:grid-cols-2",
        "b": "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4",
        "a": "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3",
    }[v]
    li_cls = "overflow-hidden text-left" if v == "b" else "overflow-hidden text-left wg-card"
    media = "aspect-[16/10] overflow-hidden" if v == "c" else "aspect-square overflow-hidden"
    if v == "b":
        media += " rounded-2xl"
    items = ""
    for it in c.items:
        price = f'<span class="wg-primary-text shrink-0 font-semibold">{esc(it.price)}</span>' if it.price else ""
        desc = f'<p class="wg-muted mt-1 text-sm">{esc(it.description)}</p>' if it.description else ""
        pad = "pt-3" if v == "b" else "p-5"
        items += (
            f'<li class="{li_cls}"><div class="{media}">{ctx.img(it.image_url, it.name)}</div>'
            f'<div class="{pad}"><div class="flex items-baseline justify-between gap-3"><h3 class="font-semibold">{esc(it.name)}</h3>{price}</div>{desc}</div></li>'
        )
    return shell(s, wrap(head + f'<ul class="{cols}">{items}</ul>'))


def r_image_gallery(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, None, s.style.align == "center")
    if v == "c":
        ul = "columns-2 gap-4 md:columns-3 [&>li]:mb-4"
    elif v == "b":
        ul = "grid gap-4 grid-cols-2 md:grid-cols-4"
    else:
        ul = "grid gap-4 grid-cols-2 md:grid-cols-3"
    items = ""
    for i, im in enumerate(c.images):
        ratio = "aspect-[3/4]" if (v == "c" and i % 3 == 0) else "aspect-square"
        items += f'<li class="overflow-hidden rounded-xl {ratio}">{ctx.img(im.url, im.alt)}</li>'
    return shell(s, wrap(head + f'<ul class="{ul}">{items}</ul>'))


def r_testimonials(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, None, s.style.align == "center")
    if v == "b":
        figs = "".join(
            '<figure class="text-center">'
            f'<blockquote class="text-xl font-medium md:text-2xl">“{esc(it.quote)}”</blockquote>'
            f'<figcaption class="wg-muted mt-3 text-sm"><strong>{esc(it.author)}</strong>{esc(" · " + it.role) if it.role else ""}</figcaption></figure>'
            for it in c.items
        )
        return shell(s, wrap(head + f'<div class="mx-auto max-w-3xl space-y-8">{figs}</div>'))
    fig_cls = "p-6 text-left wg-card" if v == "a" else "p-6 text-left wg-soft-bg rounded-2xl"
    figs = "".join(
        f'<figure class="{fig_cls}"><blockquote>“{esc(it.quote)}”</blockquote>'
        f'<figcaption class="mt-4 text-sm"><strong>{esc(it.author)}</strong>'
        + (f'<span class="wg-muted"> · {esc(it.role)}</span>' if it.role else "")
        + "</figcaption></figure>"
        for it in c.items
    )
    grid = "grid grid-cols-1 gap-6 md:grid-cols-2" if v == "c" else "grid grid-cols-1 gap-6 md:grid-cols-3"
    return shell(s, wrap(head + f'<div class="{grid}">{figs}</div>'))


def r_pricing(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, c.subheading, s.style.align == "center")
    grid = (
        "grid grid-cols-1 gap-6 items-stretch md:grid-cols-2"
        if v == "c"
        else "grid grid-cols-1 gap-6 items-stretch md:grid-cols-2 lg:grid-cols-3"
    )
    cards = ""
    for p in c.plans:
        base = "flex flex-col p-6 text-left " + ("rounded-2xl border-2 wg-divider" if v == "b" else "wg-card")
        if p.highlighted:
            base += " !border-2 wg-primary-border shadow-lg"
        period = f'<span class="wg-muted text-base font-normal"> / {esc(p.period)}</span>' if p.period else ""
        feats = "".join(
            f'<li class="flex gap-2">{icon("check", "wg-primary-text mt-1 h-4 w-4 shrink-0")}<span>{esc(f)}</span></li>'
            for f in p.features
        )
        btn = "wg-btn wg-btn-primary" if p.highlighted else "wg-btn wg-btn-outline"
        cards += (
            f'<div class="{base}"><h3 class="text-lg font-semibold">{esc(p.name)}</h3>'
            f'<p class="mt-3 text-3xl font-bold">{esc(p.price)}{period}</p>'
            f'<ul class="my-6 flex-1 space-y-2">{feats}</ul>'
            + ctx.a(p.cta_href or "#", btn, esc(p.cta_label))
            + "</div>"
        )
    return shell(s, wrap(head + f'<div class="{grid}">{cards}</div>'))


def r_faq(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    head = header(c.heading, None, s.style.align == "center")
    if v == "c":
        items = "".join(
            f'<div class="wg-card p-5"><dt class="font-semibold">{esc(it.question)}</dt><dd class="wg-muted mt-2">{esc(it.answer)}</dd></div>'
            for it in c.items
        )
        return shell(s, wrap(head + f'<dl class="grid grid-cols-1 gap-6 text-left md:grid-cols-2">{items}</dl>'))
    box = "mx-auto max-w-3xl text-left divide-y wg-divider" if v == "b" else "mx-auto max-w-3xl text-left space-y-3"
    det_cls = "group wg-card px-5 py-4" if v == "a" else "group py-4"
    items = "".join(
        f'<details class="{det_cls}"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">'
        f'{esc(it.question)}{icon("chevron_down", "h-5 w-5 shrink-0 transition-transform group-open:rotate-180")}</summary>'
        f'<p class="wg-muted mt-3">{esc(it.answer)}</p></details>'
        for it in c.items
    )
    return shell(s, wrap(head + f'<div class="{box}">{items}</div>'))


def r_contact(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    center = s.style.align == "center"
    wa = re.sub(r"\D", "", c.whatsapp or "")
    rows: list[tuple[str, str, str]] = []
    if c.email:
        rows.append(("mail", c.email, "mailto:" + quote(c.email, safe="@+._-")))
    if c.phone:
        rows.append(("phone", c.phone, "tel:" + re.sub(r"[^\d+]", "", c.phone)))
    if wa:
        rows.append(("message_circle", f"WhatsApp {c.whatsapp}", f"https://wa.me/{wa}"))
    if c.address:
        rows.append(("map_pin", c.address, ""))
    list_html = ""
    if rows:
        ul_cls = "space-y-3 inline-block text-left" if (center and v != "b") else "space-y-3"
        lis = ""
        for name, label, href in rows:
            chip = f'<span class="wg-primary-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">{icon(name, "h-4 w-4")}</span>'
            text = (
                ctx.a(href, "mt-1.5 break-all hover:underline", esc(label))
                if href
                else f'<span class="mt-1.5">{esc(label)}</span>'
            )
            lis += f'<li class="flex items-start gap-3">{chip}{text}</li>'
        list_html = f'<ul class="{ul_cls}">{lis}</ul>'
    head = header(c.heading, c.text, center)
    if v == "b":
        return shell(s, wrap(f'<div class="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">{head}{list_html}</div>'))
    if v == "a":
        return shell(s, wrap(f'<div class="grid grid-cols-1 gap-10 md:grid-cols-2">{head}<div class="md:pt-2">{list_html}</div></div>'))
    return shell(s, wrap(f"<div>{head}<div>{list_html}</div></div>"))


def r_cta(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    if v == "b":
        inner = (
            '<div class="wg-soft-bg flex flex-col items-center justify-between gap-6 rounded-3xl p-8 text-center md:flex-row md:p-12 md:text-left">'
            f'<div><h2 class="text-2xl font-bold md:text-3xl">{esc(c.heading)}</h2><p class="wg-muted mt-2">{esc(c.text)}</p></div>'
            f'<div class="shrink-0">{button(ctx, c.button)}</div></div>'
        )
        return shell(s, wrap(inner))
    if v == "c":
        inner = (
            '<div class="mx-auto max-w-2xl text-center">'
            f'<h2 class="text-3xl font-bold md:text-4xl">{esc(c.heading)}</h2><p class="wg-muted mt-3 text-lg">{esc(c.text)}</p>'
            f'<div class="mt-6">{button(ctx, c.button)}</div></div>'
        )
        return shell(s, wrap(inner))
    inner = (
        f'<h2 class="mx-auto max-w-2xl text-3xl font-bold md:text-4xl">{esc(c.heading)}</h2>'
        f'<p class="mx-auto mt-3 max-w-xl text-lg opacity-90">{esc(c.text)}</p>'
        f'<div class="mt-6">{button(ctx, c.button, "light")}</div>'
    )
    return f'<section id="{esc(s.id)}" class="wg-primary-bg py-14 text-center md:py-20">{wrap(inner)}</section>'


def r_footer(ctx: RenderContext, s) -> str:
    c, v = s.content, s.variant
    links = "".join(ctx.a(l.href, "text-sm hover:underline", esc(l.label)) for l in c.links)
    if v == "b":
        body = (
            f'<div class="text-center"><p class="text-lg font-bold">{esc(c.brand)}</p>'
            f'<nav aria-label="Footer" class="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">{links}</nav>'
            f'<p class="mt-6 text-sm opacity-75">{esc(c.text)}</p></div>'
        )
    else:
        body = (
            '<div class="flex flex-col justify-between gap-6 md:flex-row">'
            f'<div class="max-w-sm"><p class="text-lg font-bold">{esc(c.brand)}</p><p class="mt-2 text-sm opacity-75">{esc(c.text)}</p></div>'
            f'<nav aria-label="Footer" class="flex flex-wrap gap-x-6 gap-y-2 md:justify-end">{links}</nav></div>'
        )
    outer = "wg-primary-bg" if v == "c" else "border-t wg-divider"
    return shell(s, f'<div class="{outer}">{wrap(body, "py-10")}</div>', tag="footer", no_padding=True)


RENDERERS = {
    "navbar": r_navbar,
    "hero": r_hero,
    "about": r_about,
    "features": r_features,
    "services": r_services,
    "product_gallery": r_product_gallery,
    "image_gallery": r_image_gallery,
    "testimonials": r_testimonials,
    "pricing": r_pricing,
    "faq": r_faq,
    "contact": r_contact,
    "cta": r_cta,
    "footer": r_footer,
}


def render_sections(ctx: RenderContext, page: PageSpec) -> str:
    out = []
    for s in page.sections:
        fn = RENDERERS.get(s.type)
        if fn is not None:  # unknown types are skipped, never echoed
            out.append(fn(ctx, s))
    return "\n".join(out)


def theme_style(theme: Theme) -> str:
    return (
        f"--wg-primary:{safe_color(theme.primary, '#6d28d9')};"
        f"--wg-bg:{safe_color(theme.background, '#ffffff')};"
        f"--wg-text:{safe_color(theme.text, '#1e293b')};"
        f"font-family:{FONTS.get(theme.font, FONTS['sans'])}"
    )


def render_document(
    spec: WebsiteSpec, page: PageSpec, *, site_name: str, description: str, filenames: dict[str, str], ctx_warnings: list[str]
) -> str:
    ctx = RenderContext(filenames=filenames, warnings=ctx_warnings, page_title=page.title)
    body = render_sections(ctx, page)
    title = page.title if page.title.strip().lower() == site_name.strip().lower() else f"{page.title} | {site_name}"
    desc = (description or "").strip().replace("\n", " ")[:160]
    meta_desc = f'<meta name="description" content="{esc(desc)}">\n' if desc else ""
    return (
        "<!doctype html>\n"
        '<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<title>{esc(title)}</title>\n{meta_desc}"
        '<link rel="stylesheet" href="css/styles.css">\n'
        '<script src="js/script.js" defer></script>\n'
        f'</head>\n<body class="wg-site min-h-full" style="{esc(theme_style(spec.theme))}">\n'
        f"{body}\n</body>\n</html>\n"
    )
