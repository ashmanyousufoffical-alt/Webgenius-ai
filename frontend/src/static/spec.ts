/**
 * Validation and normalisation of website data, a TypeScript port of backend/app/ai/spec.py.
 *
 * Everything that enters the static edition from outside (a restored backup, a template, a
 * generated site, a saved page) passes through here, so the rules that keep exports safe
 * (link shapes, https-only images, hex colours, length limits) do not depend on the editor.
 */
import type { Section, Theme } from "@/lib/siteSpec";

export class SpecError extends Error {}

type Rec = Record<string, unknown>;
const HEX = /^#[0-9a-fA-F]{6}$/;
const HREF =
  /^(#[\w-]{0,60}|\/(?!\/)[\w\-./?=&%#]{0,200}|page:[a-z0-9-]{1,60}|https?:\/\/[^\s<>"']{1,300}|mailto:[^\s<>"']{3,200}|tel:[+\d\s\-().]{3,30})$/;
const IMAGE = /^(https:\/\/[^\s<>"']{1,500}|\/assets\/[\w\-./]{1,200})$/;
const ID = /^[a-z0-9_-]{1,40}$/;
const SLUG = /^[a-z0-9-]{1,60}$/;

const ICONS = ["sparkles", "heart", "shield", "zap", "star", "clock", "leaf", "truck", "users", "award"];
export const SECTION_TYPES = [
  "navbar", "hero", "about", "features", "services", "product_gallery", "image_gallery",
  "testimonials", "pricing", "faq", "contact", "cta", "footer",
] as const;
export const CANONICAL_ORDER = [
  "navbar", "hero", "about", "features", "services", "product_gallery", "image_gallery",
  "testimonials", "pricing", "faq", "cta", "contact", "footer",
];

const fail = (path: string, message: string): never => {
  throw new SpecError(`${path}: ${message}`);
};
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const cpLength = (s: string) => Array.from(s).length;

function text(v: unknown, path: string, max: number, opts: { min?: number; required?: boolean } = {}): string {
  if (v === undefined || v === null) {
    if (opts.required) fail(path, "is required");
    return "";
  }
  if (typeof v !== "string") return fail(path, "must be text");
  const s = v.trim();
  if (s.length < (opts.min ?? 0)) fail(path, opts.min === 1 ? "cannot be empty" : "is too short");
  if (cpLength(s) > max) fail(path, `is too long (max ${max} characters)`);
  return s;
}
const title = (v: unknown, p: string) => text(v, p, 120, { min: 1, required: true });
const short = (v: unknown, p: string) => text(v, p, 120);
const medium = (v: unknown, p: string) => text(v, p, 400);
const long = (v: unknown, p: string) => text(v, p, 2000);
const tiny = (v: unknown, p: string) => text(v, p, 30);

function oneOf<T extends string>(v: unknown, allowed: readonly T[], def: T, path: string): T {
  if (v === undefined || v === null) return def;
  if (typeof v === "string" && (allowed as readonly string[]).includes(v)) return v as T;
  return fail(path, `must be one of ${allowed.join(", ")}`);
}

export function color(v: unknown, path: string): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!HEX.test(s)) fail(path, "Color must look like #1a2b3c");
  return s.toLowerCase();
}
const optColor = (v: unknown, p: string) => (v === undefined || v === null || v === "" ? null : color(v, p));
function href(v: unknown, path: string): string {
  if (v === undefined || v === null) return "#";
  const s = typeof v === "string" ? v.trim() : "";
  if (!HREF.test(s)) fail(path, "Unsafe or invalid link");
  return s;
}
function optImage(v: unknown, path: string): string | null {
  if (v === undefined || v === null || v === "") return null;
  const s = typeof v === "string" ? v.trim() : "";
  if (s.includes("..") || !IMAGE.test(s)) fail(path, "Image must be an https URL or an /assets/ path");
  return s;
}
function link(v: unknown, path: string): { label: string; href: string } {
  if (!isRec(v)) return fail(path, "must be a link");
  return { label: text(v.label, `${path}.label`, 60, { min: 1, required: true }), href: href(v.href, `${path}.href`) };
}
const optLink = (v: unknown, p: string) => (v === undefined || v === null ? null : link(v, p));

function list<T>(v: unknown, path: string, max: number, each: (item: unknown, p: string) => T): T[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return fail(path, "must be a list");
  if (v.length > max) fail(path, `has too many entries (max ${max})`);
  return v.map((item, i) => each(item, `${path}[${i}]`));
}
function rec(v: unknown, path: string): Rec {
  return isRec(v) ? v : fail(path, "must be an object");
}

// ----------------------------------------------------------------------------- sections
function content(type: string, raw: unknown, p: string): Rec {
  const c = rec(raw, p);
  const f = (k: string) => `${p}.${k}`;
  switch (type) {
    case "navbar":
      return { brand: title(c.brand, f("brand")), links: list(c.links, f("links"), 8, link), cta: optLink(c.cta, f("cta")) };
    case "hero":
      return {
        heading: title(c.heading, f("heading")), subheading: medium(c.subheading, f("subheading")),
        cta_primary: optLink(c.cta_primary, f("cta_primary")), cta_secondary: optLink(c.cta_secondary, f("cta_secondary")),
        image_url: optImage(c.image_url, f("image_url")),
      };
    case "about":
      return { heading: title(c.heading, f("heading")), body: long(c.body, f("body")), image_url: optImage(c.image_url, f("image_url")) };
    case "features":
      return {
        heading: title(c.heading, f("heading")), subheading: medium(c.subheading, f("subheading")),
        items: list(c.items, f("items"), 12, (i, ip) => {
          const r = rec(i, ip);
          return { title: title(r.title, `${ip}.title`), text: medium(r.text, `${ip}.text`), icon: oneOf(r.icon, ICONS, "sparkles", `${ip}.icon`) };
        }),
      };
    case "services":
      return {
        heading: title(c.heading, f("heading")), subheading: medium(c.subheading, f("subheading")),
        items: list(c.items, f("items"), 12, (i, ip) => {
          const r = rec(i, ip);
          return { title: title(r.title, `${ip}.title`), text: medium(r.text, `${ip}.text`), price: tiny(r.price, `${ip}.price`) };
        }),
      };
    case "product_gallery":
      return {
        heading: title(c.heading, f("heading")), subheading: medium(c.subheading, f("subheading")),
        items: list(c.items, f("items"), 12, (i, ip) => {
          const r = rec(i, ip);
          return {
            name: title(r.name, `${ip}.name`), description: medium(r.description, `${ip}.description`),
            price: tiny(r.price, `${ip}.price`), image_url: optImage(r.image_url, `${ip}.image_url`),
          };
        }),
      };
    case "image_gallery":
      return {
        heading: title(c.heading, f("heading")),
        images: list(c.images, f("images"), 12, (i, ip) => {
          const r = rec(i, ip);
          return { alt: short(r.alt, `${ip}.alt`), url: optImage(r.url, `${ip}.url`) };
        }),
      };
    case "testimonials":
      return {
        heading: title(c.heading, f("heading")),
        items: list(c.items, f("items"), 8, (i, ip) => {
          const r = rec(i, ip);
          return {
            quote: text(r.quote, `${ip}.quote`, 400, { required: true }), author: text(r.author, `${ip}.author`, 120, { required: true }),
            role: short(r.role, `${ip}.role`),
          };
        }),
      };
    case "pricing":
      return {
        heading: title(c.heading, f("heading")), subheading: medium(c.subheading, f("subheading")),
        plans: list(c.plans, f("plans"), 4, (i, ip) => {
          const r = rec(i, ip);
          return {
            name: title(r.name, `${ip}.name`), price: tiny(r.price, `${ip}.price`), period: tiny(r.period, `${ip}.period`),
            features: list(r.features, `${ip}.features`, 8, (x, xp) => short(x, xp)),
            cta_label: r.cta_label === undefined ? "Choose plan" : text(r.cta_label, `${ip}.cta_label`, 60, { min: 1 }),
            cta_href: href(r.cta_href, `${ip}.cta_href`), highlighted: r.highlighted === true,
          };
        }),
      };
    case "faq":
      return {
        heading: title(c.heading, f("heading")),
        items: list(c.items, f("items"), 12, (i, ip) => {
          const r = rec(i, ip);
          return { question: title(r.question, `${ip}.question`), answer: medium(r.answer, `${ip}.answer`) };
        }),
      };
    case "contact":
      return {
        heading: title(c.heading, f("heading")), text: medium(c.text, f("text")), email: short(c.email, f("email")),
        phone: tiny(c.phone, f("phone")), address: medium(c.address, f("address")), whatsapp: tiny(c.whatsapp, f("whatsapp")),
      };
    case "cta":
      return { heading: title(c.heading, f("heading")), text: medium(c.text, f("text")), button: link(c.button, f("button")) };
    case "footer":
      return { brand: title(c.brand, f("brand")), text: medium(c.text, f("text")), links: list(c.links, f("links"), 8, link) };
  }
  return fail(p, `unknown section type "${type}"`);
}

export function parseSection(raw: unknown, path = "section"): Section {
  const s = rec(raw, path);
  const type = oneOf(s.type, SECTION_TYPES, "hero" as (typeof SECTION_TYPES)[number], `${path}.type`);
  if (s.type === undefined) fail(`${path}.type`, "is required");
  const id = text(s.id, `${path}.id`, 40, { required: true });
  if (!ID.test(id)) fail(`${path}.id`, "may only use a-z, 0-9, - and _");
  const st = isRec(s.style) ? s.style : {};
  return {
    id,
    variant: oneOf(s.variant, ["a", "b", "c"] as const, "a", `${path}.variant`),
    style: {
      background_color: optColor(st.background_color, `${path}.style.background_color`),
      text_color: optColor(st.text_color, `${path}.style.text_color`),
      padding_y: oneOf(st.padding_y, ["sm", "md", "lg"] as const, "md", `${path}.style.padding_y`),
      align: oneOf(st.align, ["left", "center"] as const, "left", `${path}.style.align`),
    },
    type,
    content: content(type, s.content, `${path}.content`),
  } as unknown as Section;
}

export function parseSections(raw: unknown, path = "sections"): Section[] {
  const sections = list(raw, path, 30, parseSection);
  const ids = sections.map((s) => s.id);
  if (new Set(ids).size !== ids.length) fail(path, "Section ids must be unique within a page");
  return sections;
}

export function parseTheme(raw: unknown, path = "theme"): Theme {
  const t = raw === undefined || raw === null ? {} : rec(raw, path);
  return {
    primary: t.primary === undefined ? "#6d28d9" : color(t.primary, `${path}.primary`),
    background: t.background === undefined ? "#ffffff" : color(t.background, `${path}.background`),
    text: t.text === undefined ? "#1e293b" : color(t.text, `${path}.text`),
    font: oneOf(t.font, ["sans", "serif", "rounded", "mono"] as const, "sans", `${path}.font`),
  };
}

export interface PageSpec {
  sections: Section[];
  title: string;
  slug: string;
}
export interface WebsiteSpec {
  theme: Theme;
  pages: PageSpec[];
}

export function parseWebsite(raw: unknown): WebsiteSpec {
  const r = rec(raw, "site");
  const pages = list(r.pages, "pages", 8, (p, pp) => {
    const o = rec(p, pp);
    const slug = text(o.slug, `${pp}.slug`, 60, { required: true });
    if (!SLUG.test(slug)) fail(`${pp}.slug`, "may only use a-z, 0-9 and -");
    return { sections: parseSections(o.sections, `${pp}.sections`), title: title(o.title, `${pp}.title`), slug };
  });
  if (pages.length === 0) fail("pages", "needs at least one page");
  if (new Set(pages.map((p) => p.slug)).size !== pages.length) fail("pages", "Page slugs must be unique");
  return { theme: parseTheme(r.theme), pages };
}
