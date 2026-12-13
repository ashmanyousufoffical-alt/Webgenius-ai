/**
 * Static HTML renderer, a line-for-line TypeScript port of backend/app/export/html_site.py.
 * Output must match the Python exporter byte for byte (checked by the parity test), so the
 * class strings are kept in full and escaping follows Python's html.escape(quote=True).
 */
import assets from "../data/exportAssets.json";
import type { PageSpec, WebsiteSpec } from "../spec";

const ICONS = assets.icons as Record<string, string>;
const HEX = /^#[0-9a-fA-F]{6}$/;
const SLUG = /^[a-z0-9-]{1,60}$/;

export const FONTS: Record<string, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace',
  rounded: 'ui-rounded, "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif',
};
const PADDING: Record<string, string> = { sm: "py-8 md:py-10", md: "py-12 md:py-16", lg: "py-16 md:py-28" };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function esc(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

function icon(name: string, cssClass: string, style = ""): string {
  let svg = ICONS[name] || ICONS["sparkles"];
  svg = svg.split("__C__").join(esc(cssClass));
  if (style) svg = svg.replace("<svg ", `<svg style="${esc(style)}" `);
  return svg;
}

const safeColor = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : fallback);
const cps = (s: string, n: number) => Array.from(s).slice(0, n).join("");

/** urllib.parse.quote(s, safe="@+._-") */
function pyQuote(s: string): string {
  const keep = /[A-Za-z0-9_.\-~@+]/;
  let out = "";
  for (const byte of new TextEncoder().encode(s)) {
    const ch = String.fromCharCode(byte);
    out += byte < 128 && keep.test(ch) ? ch : "%" + byte.toString(16).toUpperCase().padStart(2, "0");
  }
  return out;
}

function stripSlashes(s: string): string {
  return s.replace(/^\/+/, "").replace(/\/+$/, "");
}

export function pageFilenames(pages: PageSpec[]): Record<string, string> {
  const home = (pages.find((p) => p.slug === "home") ?? pages[0]).slug;
  const names: Record<string, string> = {};
  const used = new Set(["index.html"]);
  for (const p of pages) {
    if (p.slug === home) {
      names[p.slug] = "index.html";
      continue;
    }
    const base = SLUG.test(p.slug) ? p.slug : "page";
    let candidate = `${base}.html`;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${n}.html`;
      n += 1;
    }
    used.add(candidate);
    names[p.slug] = candidate;
  }
  return names;
}

class Ctx {
  constructor(public filenames: Record<string, string>, public warnings: string[]) {}
  warn(text: string) {
    if (!this.warnings.includes(text)) this.warnings.push(text);
  }
  linkAttrs(href: string): string {
    if (href.startsWith("page:")) {
      const slug = href.slice(5);
      if (Object.prototype.hasOwnProperty.call(this.filenames, slug)) return `href="${esc(this.filenames[slug])}"`;
      this.warn(`A link points to a page that does not exist ("${slug}"); it was made inert.`);
      return 'href="#"';
    }
    if (href.startsWith("#")) return `href="${esc(href)}"`;
    if (/^https?:\/\//i.test(href)) return `href="${esc(href)}" target="_blank" rel="noopener noreferrer"`;
    if (/^(mailto:|tel:)/i.test(href)) return `href="${esc(href)}"`;
    if (href.startsWith("/") && !href.startsWith("//")) {
      const slug = stripSlashes(href).split("?")[0].split("#")[0];
      if (Object.prototype.hasOwnProperty.call(this.filenames, slug)) return `href="${esc(this.filenames[slug])}"`;
      this.warn(`A link to "${href}" does not match any page, so it was made inert.`);
      return 'href="#"';
    }
    this.warn("A link with an unsupported address was made inert.");
    return 'href="#"';
  }
  a(href: string, cls: string, inner: string, extra = ""): string {
    return `<a ${this.linkAttrs(href)} class="${esc(cls)}"${extra}>${inner}</a>`;
  }
  img(url: string | null | undefined, alt = "", cls = ""): string {
    if (url && url.startsWith("https://")) {
      return (
        `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" ` +
        `class="h-full w-full object-cover ${esc(cls)}">`
      );
    }
    if (url) {
      this.warn(
        "Some images point to files in /assets/. Uploads are not part of this version, " +
          "so those images show a placeholder instead.",
      );
    }
    return (
      `<div aria-hidden="true" class="wg-placeholder flex h-full w-full items-center justify-center ${esc(cls)}">` +
      `${icon("image", "h-8 w-8 opacity-40 wg-primary-text")}</div>`
    );
  }
}

const wrap = (inner: string, extra = "") => `<div class="mx-auto w-full max-w-6xl px-5 md:px-8 ${esc(extra)}">${inner}</div>`;

function button(ctx: Ctx, link: Any, kind = "primary"): string {
  const classes: Record<string, string> = {
    primary: "wg-btn wg-btn-primary",
    outline: "wg-btn wg-btn-outline",
    light: "wg-btn wg-btn-light",
    "ghost-light": "wg-btn wg-btn-ghost-light",
  };
  return ctx.a(link.href, classes[kind], esc(link.label));
}

function header(heading: string, sub: string | null, center: boolean): string {
  const box = center ? "mb-8 md:mb-10 max-w-2xl mx-auto text-center" : "mb-8 md:mb-10 max-w-2xl";
  let out = `<div class="${box}"><h2 class="font-bold tracking-tight text-3xl md:text-4xl">${esc(heading)}</h2>`;
  if (sub) out += `<p class="wg-muted mt-3 text-lg">${esc(sub)}</p>`;
  return out + "</div>";
}

function shell(section: Any, inner: string, tag = "section", noPadding = false): string {
  const style = section.style;
  const css: string[] = [];
  if (style.background_color) {
    css.push(`--wg-bg:${safeColor(style.background_color, "#ffffff")}`);
    css.push("background-color:var(--wg-bg)");
  }
  if (style.text_color) {
    css.push(`--wg-text:${safeColor(style.text_color, "#1e293b")}`);
    css.push("color:var(--wg-text)");
  }
  const classes = (noPadding ? "" : PADDING[style.padding_y]) + (style.align === "center" ? " text-center" : "");
  const styleAttr = css.length ? ` style="${esc(css.join(";"))}"` : "";
  return `<${tag} id="${esc(section.id)}" class="${esc(classes.trim())}"${styleAttr}>${inner}</${tag}>`;
}

const j = (xs: string[]) => xs.join("");

function rNavbar(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const center = v === "b";
  const filled = v === "c";
  const navCls = center
    ? "hidden shrink-0 md:flex items-center gap-6 absolute left-1/2 -translate-x-1/2"
    : "hidden shrink-0 md:flex items-center gap-6";
  const links = j(c.links.map((l: Any) => ctx.a(l.href, "whitespace-nowrap text-sm font-medium hover:underline", esc(l.label))));
  const mobileLinks = j(c.links.map((l: Any) => ctx.a(l.href, "py-1 font-medium", esc(l.label))));
  const cta = c.cta ? button(ctx, c.cta, filled ? "light" : "primary") : "";
  const bar =
    wrap(
      `<span class="min-w-0 text-xl font-bold tracking-tight">${esc(c.brand)}</span>` +
        `<nav aria-label="Main" class="${navCls}">${links}</nav>` +
        `<div class="hidden shrink-0 whitespace-nowrap md:block">${cta}</div>` +
        '<button type="button" class="shrink-0 rounded-lg p-2 md:hidden" aria-label="Open menu" ' +
        'aria-expanded="false" data-wg-menu-button>' +
        `<span data-wg-icon-open>${icon("menu", "h-6 w-6")}</span>` +
        `<span data-wg-icon-close class="hidden">${icon("x", "h-6 w-6")}</span></button>`,
      "relative flex items-center justify-between gap-4 py-4",
    ) +
    '<div class="hidden" data-wg-menu-panel>' +
    wrap(`${mobileLinks}${cta}`, "flex flex-col gap-3 pb-4 md:hidden") +
    "</div>";
  const outer = filled ? "wg-primary-bg" : "border-b wg-divider";
  return shell(s, `<div class="${outer}">${bar}</div>`, "header", true);
}

function rHero(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const center = s.style.align === "center";
  const buttons = (onDark: boolean) => {
    const row = center || v === "b" ? "mt-8 flex flex-wrap gap-3 justify-center" : "mt-8 flex flex-wrap gap-3";
    let out = `<div class="${row}">`;
    if (c.cta_primary) out += button(ctx, c.cta_primary, onDark ? "light" : "primary");
    if (c.cta_secondary) out += button(ctx, c.cta_secondary, onDark ? "ghost-light" : "outline");
    return out + "</div>";
  };
  if (v === "b") {
    let body =
      '<div class="mx-auto max-w-3xl text-center">' +
      `<h1 class="text-4xl font-bold tracking-tight md:text-6xl">${esc(c.heading)}</h1>` +
      `<p class="wg-muted mt-5 text-lg md:text-xl">${esc(c.subheading)}</p>${buttons(false)}</div>`;
    if (c.image_url) body += `<div class="mt-12 aspect-[16/7] overflow-hidden rounded-2xl">${ctx.img(c.image_url)}</div>`;
    return shell(s, wrap(body));
  }
  if (v === "c") {
    const bg = c.image_url ? `<div class="absolute inset-0 opacity-25">${ctx.img(c.image_url)}</div>` : "";
    const inner =
      `<h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">${esc(c.heading)}</h1>` +
      `<p class="mx-auto mt-5 max-w-2xl text-lg opacity-90 md:text-xl">${esc(c.subheading)}</p>${buttons(true)}`;
    return (
      `<section id="${esc(s.id)}" class="wg-primary-bg relative overflow-hidden">${bg}` +
      wrap(inner, "relative py-20 text-center md:py-32") +
      "</section>"
    );
  }
  const left =
    `<div><h1 class="text-4xl font-bold tracking-tight md:text-6xl">${esc(c.heading)}</h1>` +
    `<p class="wg-muted mt-5 text-lg md:text-xl">${esc(c.subheading)}</p>${buttons(false)}</div>`;
  const right = `<div class="aspect-[4/3] overflow-hidden rounded-2xl">${ctx.img(c.image_url)}</div>`;
  return shell(s, wrap(left + right, "grid grid-cols-1 items-center gap-10 md:grid-cols-2"));
}

function rAbout(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const paras = j(String(c.body).split(/\n{2,}/).filter((p) => p).map((p) => `<p>${esc(p)}</p>`));
  const text =
    `<div><h2 class="text-3xl font-bold tracking-tight md:text-4xl">${esc(c.heading)}</h2>` +
    `<div class="wg-muted mt-4 space-y-4 text-lg">${paras}</div></div>`;
  if (v === "c") return shell(s, wrap(`<div class="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">${text}</div>`));
  const img = `<div class="aspect-[4/3] overflow-hidden rounded-2xl">${ctx.img(c.image_url)}</div>`;
  const body = v === "b" ? text + img : img + text;
  return shell(s, wrap(body, "grid grid-cols-1 items-center gap-10 md:grid-cols-2"));
}

function rFeatures(_ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, c.subheading, s.style.align === "center");
  if (v === "b") {
    const items = j(
      c.items.map(
        (it: Any) =>
          '<li class="flex gap-4 text-left">' +
          `<span class="wg-primary-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">${icon(it.icon, "h-5 w-5")}</span>` +
          `<div><h3 class="text-lg font-semibold">${esc(it.title)}</h3><p class="wg-muted mt-1">${esc(it.text)}</p></div></li>`,
      ),
    );
    return shell(s, wrap(head + `<ul class="grid grid-cols-1 gap-6 md:grid-cols-2">${items}</ul>`));
  }
  const liCls = v === "a" ? "wg-card p-6 text-left" : "wg-soft-bg rounded-2xl p-5 text-left";
  const items = j(
    c.items.map(
      (it: Any) =>
        `<li class="${liCls}">` +
        `<span class="wg-primary-bg mb-4 flex h-11 w-11 items-center justify-center rounded-xl">${icon(it.icon, "h-5 w-5")}</span>` +
        `<h3 class="text-lg font-semibold">${esc(it.title)}</h3><p class="wg-muted mt-2">${esc(it.text)}</p></li>`,
    ),
  );
  const grid =
    v === "c" ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3";
  return shell(s, wrap(head + `<ul class="${grid}">${items}</ul>`));
}

function rServices(_ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, c.subheading, s.style.align === "center");
  if (v === "b") {
    const items = j(
      c.items.map(
        (it: Any) =>
          '<li class="flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:justify-between md:gap-8">' +
          `<div><h3 class="text-lg font-semibold">${esc(it.title)}</h3><p class="wg-muted mt-1">${esc(it.text)}</p></div>` +
          (it.price ? `<span class="wg-primary-text shrink-0 font-semibold">${esc(it.price)}</span>` : "") +
          "</li>",
      ),
    );
    return shell(s, wrap(head + `<ul class="divide-y wg-divider border-y wg-divider text-left">${items}</ul>`));
  }
  const liCls = v === "a" ? "text-left p-6 wg-card" : "text-left p-6 border-l-4 wg-primary-border wg-soft-bg rounded-r-2xl";
  const items = j(
    c.items.map(
      (it: Any) =>
        `<li class="${liCls}"><h3 class="text-lg font-semibold">${esc(it.title)}</h3><p class="wg-muted mt-2">${esc(it.text)}</p>` +
        (it.price ? `<p class="wg-primary-text mt-3 font-semibold">${esc(it.price)}</p>` : "") +
        "</li>",
    ),
  );
  const grid = v === "c" ? "grid grid-cols-1 gap-6 sm:grid-cols-2" : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3";
  return shell(s, wrap(head + `<ul class="${grid}">${items}</ul>`));
}

function rProductGallery(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, c.subheading, s.style.align === "center");
  const cols: Record<string, string> = {
    c: "grid grid-cols-1 gap-6 sm:grid-cols-2",
    b: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4",
    a: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3",
  };
  const liCls = v === "b" ? "overflow-hidden text-left" : "overflow-hidden text-left wg-card";
  let media = v === "c" ? "aspect-[16/10] overflow-hidden" : "aspect-square overflow-hidden";
  if (v === "b") media += " rounded-2xl";
  let items = "";
  for (const it of c.items) {
    const price = it.price ? `<span class="wg-primary-text shrink-0 font-semibold">${esc(it.price)}</span>` : "";
    const desc = it.description ? `<p class="wg-muted mt-1 text-sm">${esc(it.description)}</p>` : "";
    const pad = v === "b" ? "pt-3" : "p-5";
    items +=
      `<li class="${liCls}"><div class="${media}">${ctx.img(it.image_url, it.name)}</div>` +
      `<div class="${pad}"><div class="flex items-baseline justify-between gap-3"><h3 class="font-semibold">${esc(it.name)}</h3>${price}</div>${desc}</div></li>`;
  }
  return shell(s, wrap(head + `<ul class="${cols[v]}">${items}</ul>`));
}

function rImageGallery(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, null, s.style.align === "center");
  const ul =
    v === "c"
      ? "columns-2 gap-4 md:columns-3 [&>li]:mb-4"
      : v === "b"
        ? "grid gap-4 grid-cols-2 md:grid-cols-4"
        : "grid gap-4 grid-cols-2 md:grid-cols-3";
  let items = "";
  c.images.forEach((im: Any, i: number) => {
    const ratio = v === "c" && i % 3 === 0 ? "aspect-[3/4]" : "aspect-square";
    items += `<li class="overflow-hidden rounded-xl ${ratio}">${ctx.img(im.url, im.alt)}</li>`;
  });
  return shell(s, wrap(head + `<ul class="${ul}">${items}</ul>`));
}

function rTestimonials(_ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, null, s.style.align === "center");
  if (v === "b") {
    const figs = j(
      c.items.map(
        (it: Any) =>
          '<figure class="text-center">' +
          `<blockquote class="text-xl font-medium md:text-2xl">“${esc(it.quote)}”</blockquote>` +
          `<figcaption class="wg-muted mt-3 text-sm"><strong>${esc(it.author)}</strong>${it.role ? esc(" · " + it.role) : ""}</figcaption></figure>`,
      ),
    );
    return shell(s, wrap(head + `<div class="mx-auto max-w-3xl space-y-8">${figs}</div>`));
  }
  const figCls = v === "a" ? "p-6 text-left wg-card" : "p-6 text-left wg-soft-bg rounded-2xl";
  const figs = j(
    c.items.map(
      (it: Any) =>
        `<figure class="${figCls}"><blockquote>“${esc(it.quote)}”</blockquote>` +
        `<figcaption class="mt-4 text-sm"><strong>${esc(it.author)}</strong>` +
        (it.role ? `<span class="wg-muted"> · ${esc(it.role)}</span>` : "") +
        "</figcaption></figure>",
    ),
  );
  const grid = v === "c" ? "grid grid-cols-1 gap-6 md:grid-cols-2" : "grid grid-cols-1 gap-6 md:grid-cols-3";
  return shell(s, wrap(head + `<div class="${grid}">${figs}</div>`));
}

function rPricing(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, c.subheading, s.style.align === "center");
  const grid =
    v === "c"
      ? "grid grid-cols-1 gap-6 items-stretch md:grid-cols-2"
      : "grid grid-cols-1 gap-6 items-stretch md:grid-cols-2 lg:grid-cols-3";
  let cards = "";
  for (const p of c.plans) {
    let base = "flex flex-col p-6 text-left " + (v === "b" ? "rounded-2xl border-2 wg-divider" : "wg-card");
    if (p.highlighted) base += " !border-2 wg-primary-border shadow-lg";
    const period = p.period ? `<span class="wg-muted text-base font-normal"> / ${esc(p.period)}</span>` : "";
    const feats = j(
      p.features.map(
        (f: string) =>
          `<li class="flex gap-2">${icon("check", "wg-primary-text mt-1 h-4 w-4 shrink-0")}<span>${esc(f)}</span></li>`,
      ),
    );
    const btn = p.highlighted ? "wg-btn wg-btn-primary" : "wg-btn wg-btn-outline";
    cards +=
      `<div class="${base}"><h3 class="text-lg font-semibold">${esc(p.name)}</h3>` +
      `<p class="mt-3 text-3xl font-bold">${esc(p.price)}${period}</p>` +
      `<ul class="my-6 flex-1 space-y-2">${feats}</ul>` +
      ctx.a(p.cta_href || "#", btn, esc(p.cta_label)) +
      "</div>";
  }
  return shell(s, wrap(head + `<div class="${grid}">${cards}</div>`));
}

function rFaq(_ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const head = header(c.heading, null, s.style.align === "center");
  if (v === "c") {
    const items = j(
      c.items.map(
        (it: Any) =>
          `<div class="wg-card p-5"><dt class="font-semibold">${esc(it.question)}</dt><dd class="wg-muted mt-2">${esc(it.answer)}</dd></div>`,
      ),
    );
    return shell(s, wrap(head + `<dl class="grid grid-cols-1 gap-6 text-left md:grid-cols-2">${items}</dl>`));
  }
  const box = v === "b" ? "mx-auto max-w-3xl text-left divide-y wg-divider" : "mx-auto max-w-3xl text-left space-y-3";
  const detCls = v === "a" ? "group wg-card px-5 py-4" : "group py-4";
  const items = j(
    c.items.map(
      (it: Any) =>
        `<details class="${detCls}"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">` +
        `${esc(it.question)}${icon("chevron_down", "h-5 w-5 shrink-0 transition-transform group-open:rotate-180")}</summary>` +
        `<p class="wg-muted mt-3">${esc(it.answer)}</p></details>`,
    ),
  );
  return shell(s, wrap(head + `<div class="${box}">${items}</div>`));
}

function rContact(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const center = s.style.align === "center";
  const wa = String(c.whatsapp || "").replace(/\D/g, "");
  const rows: [string, string, string][] = [];
  if (c.email) rows.push(["mail", c.email, "mailto:" + pyQuote(c.email)]);
  if (c.phone) rows.push(["phone", c.phone, "tel:" + String(c.phone).replace(/[^\d+]/g, "")]);
  if (wa) rows.push(["message_circle", `WhatsApp ${c.whatsapp}`, `https://wa.me/${wa}`]);
  if (c.address) rows.push(["map_pin", c.address, ""]);
  let listHtml = "";
  if (rows.length) {
    const ulCls = center && v !== "b" ? "space-y-3 inline-block text-left" : "space-y-3";
    let lis = "";
    for (const [name, label, href] of rows) {
      const chip = `<span class="wg-primary-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">${icon(name, "h-4 w-4")}</span>`;
      const text = href ? ctx.a(href, "mt-1.5 break-all hover:underline", esc(label)) : `<span class="mt-1.5">${esc(label)}</span>`;
      lis += `<li class="flex items-start gap-3">${chip}${text}</li>`;
    }
    listHtml = `<ul class="${ulCls}">${lis}</ul>`;
  }
  const head = header(c.heading, c.text, center);
  if (v === "b") return shell(s, wrap(`<div class="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">${head}${listHtml}</div>`));
  if (v === "a")
    return shell(s, wrap(`<div class="grid grid-cols-1 gap-10 md:grid-cols-2">${head}<div class="md:pt-2">${listHtml}</div></div>`));
  return shell(s, wrap(`<div>${head}<div>${listHtml}</div></div>`));
}

function rCta(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  if (v === "b") {
    const inner =
      '<div class="wg-soft-bg flex flex-col items-center justify-between gap-6 rounded-3xl p-8 text-center md:flex-row md:p-12 md:text-left">' +
      `<div><h2 class="text-2xl font-bold md:text-3xl">${esc(c.heading)}</h2><p class="wg-muted mt-2">${esc(c.text)}</p></div>` +
      `<div class="shrink-0">${button(ctx, c.button)}</div></div>`;
    return shell(s, wrap(inner));
  }
  if (v === "c") {
    const inner =
      '<div class="mx-auto max-w-2xl text-center">' +
      `<h2 class="text-3xl font-bold md:text-4xl">${esc(c.heading)}</h2><p class="wg-muted mt-3 text-lg">${esc(c.text)}</p>` +
      `<div class="mt-6">${button(ctx, c.button)}</div></div>`;
    return shell(s, wrap(inner));
  }
  const inner =
    `<h2 class="mx-auto max-w-2xl text-3xl font-bold md:text-4xl">${esc(c.heading)}</h2>` +
    `<p class="mx-auto mt-3 max-w-xl text-lg opacity-90">${esc(c.text)}</p>` +
    `<div class="mt-6">${button(ctx, c.button, "light")}</div>`;
  return `<section id="${esc(s.id)}" class="wg-primary-bg py-14 text-center md:py-20">${wrap(inner)}</section>`;
}

function rFooter(ctx: Ctx, s: Any): string {
  const c = s.content;
  const v = s.variant;
  const links = j(c.links.map((l: Any) => ctx.a(l.href, "text-sm hover:underline", esc(l.label))));
  let body: string;
  if (v === "b") {
    body =
      `<div class="text-center"><p class="text-lg font-bold">${esc(c.brand)}</p>` +
      `<nav aria-label="Footer" class="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">${links}</nav>` +
      `<p class="mt-6 text-sm opacity-75">${esc(c.text)}</p></div>`;
  } else {
    body =
      '<div class="flex flex-col justify-between gap-6 md:flex-row">' +
      `<div class="max-w-sm"><p class="text-lg font-bold">${esc(c.brand)}</p><p class="mt-2 text-sm opacity-75">${esc(c.text)}</p></div>` +
      `<nav aria-label="Footer" class="flex flex-wrap gap-x-6 gap-y-2 md:justify-end">${links}</nav></div>`;
  }
  const outer = v === "c" ? "wg-primary-bg" : "border-t wg-divider";
  return shell(s, `<div class="${outer}">${wrap(body, "py-10")}</div>`, "footer", true);
}

const RENDERERS: Record<string, (ctx: Ctx, s: Any) => string> = {
  navbar: rNavbar, hero: rHero, about: rAbout, features: rFeatures, services: rServices,
  product_gallery: rProductGallery, image_gallery: rImageGallery, testimonials: rTestimonials,
  pricing: rPricing, faq: rFaq, contact: rContact, cta: rCta, footer: rFooter,
};

export function themeStyle(theme: Any): string {
  return (
    `--wg-primary:${safeColor(theme.primary, "#6d28d9")};` +
    `--wg-bg:${safeColor(theme.background, "#ffffff")};` +
    `--wg-text:${safeColor(theme.text, "#1e293b")};` +
    `font-family:${FONTS[theme.font] ?? FONTS.sans}`
  );
}

export function renderDocument(
  spec: WebsiteSpec,
  page: PageSpec,
  opts: { siteName: string; description: string; filenames: Record<string, string>; warnings: string[] },
): string {
  const ctx = new Ctx(opts.filenames, opts.warnings);
  const body = page.sections.map((s) => RENDERERS[s.type]?.(ctx, s)).filter((x) => x !== undefined).join("\n");
  const title =
    page.title.trim().toLowerCase() === opts.siteName.trim().toLowerCase() ? page.title : `${page.title} | ${opts.siteName}`;
  const desc = cps((opts.description || "").trim().replace(/\n/g, " "), 160);
  const metaDesc = desc ? `<meta name="description" content="${esc(desc)}">\n` : "";
  return (
    "<!doctype html>\n" +
    '<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    `<title>${esc(title)}</title>\n${metaDesc}` +
    '<link rel="stylesheet" href="css/styles.css">\n' +
    '<script src="js/script.js" defer></script>\n' +
    `</head>\n<body class="wg-site min-h-full" style="${esc(themeStyle(spec.theme))}">\n` +
    `${body}\n</body>\n</html>\n`
  );
}
