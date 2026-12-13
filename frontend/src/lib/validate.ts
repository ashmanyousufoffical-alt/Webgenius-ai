/** Client-side mirrors of the server's rules, so mistakes are shown next to the field. The server stays the authority. */
import type { Section } from "./siteSpec";

const HREF =
  /^(#[\w-]{0,60}|\/(?!\/)[\w\-./?=&%#]{0,200}|page:[a-z0-9-]{1,60}|https?:\/\/[^\s<>"']{1,300}|mailto:[^\s<>"']{3,200}|tel:[+\d\s\-().]{3,30})$/;
const IMAGE = /^(https:\/\/[^\s<>"']{1,500}|\/assets\/[\w\-./]{1,200})$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

export const isHex = (v: string) => HEX.test(v);

export function hrefError(v: string): string | null {
  if (!v) return "Enter a link";
  return HREF.test(v) ? null : "Use #section, page:slug, https://…, mailto: or tel:";
}

/** Empty is fine (no image). */
export function imageError(v: string | null | undefined): string | null {
  if (!v) return null;
  return !v.includes("..") && IMAGE.test(v) ? null : "Use an https:// image address";
}

/** Fields that may not be empty, per the server schema. */
const REQUIRED: Record<string, string[]> = {
  navbar: ["brand"], hero: ["heading"], about: ["heading"], features: ["heading"], services: ["heading"],
  product_gallery: ["heading"], image_gallery: ["heading"], testimonials: ["heading"], pricing: ["heading"],
  faq: ["heading"], contact: ["heading"], cta: ["heading"], footer: ["brand"],
};

/** Every problem in a page that would make the server refuse to save it. */
export function problemsIn(sections: Section[]): { sectionId: string; message: string }[] {
  const out: { sectionId: string; message: string }[] = [];
  const add = (sectionId: string, message: string) => out.push({ sectionId, message });
  const link = (id: string, l: { label: string; href: string } | null | undefined, name: string) => {
    if (!l) return;
    if (!l.label.trim()) add(id, `${name}: button text is empty`);
    const e = hrefError(l.href);
    if (e) add(id, `${name}: ${e}`);
  };

  for (const s of sections) {
    const c = s.content as unknown as Record<string, unknown>;
    for (const f of REQUIRED[s.type] ?? []) {
      if (typeof c[f] !== "string" || !(c[f] as string).trim()) add(s.id, `"${f === "brand" ? "Brand name" : "Heading"}" can't be empty`);
    }
    if (s.type === "navbar") { s.content.links.forEach((l, i) => link(s.id, l, `Menu link ${i + 1}`)); link(s.id, s.content.cta, "Menu button"); }
    if (s.type === "hero") { link(s.id, s.content.cta_primary, "Main button"); link(s.id, s.content.cta_secondary, "Second button"); const e = imageError(s.content.image_url); if (e) add(s.id, `Image: ${e}`); }
    if (s.type === "about") { const e = imageError(s.content.image_url); if (e) add(s.id, `Image: ${e}`); }
    if (s.type === "cta") link(s.id, s.content.button, "Button");
    if (s.type === "footer") s.content.links.forEach((l, i) => link(s.id, l, `Footer link ${i + 1}`));
    if (s.type === "pricing") s.content.plans.forEach((p, i) => { const e = hrefError(p.cta_href); if (e) add(s.id, `Plan ${i + 1} button: ${e}`); if (!p.name.trim()) add(s.id, `Plan ${i + 1} needs a name`); if (!p.cta_label.trim()) add(s.id, `Plan ${i + 1} button text is empty`); });
    if (s.type === "product_gallery") s.content.items.forEach((p, i) => { const e = imageError(p.image_url); if (e) add(s.id, `Product ${i + 1} image: ${e}`); if (!p.name.trim()) add(s.id, `Product ${i + 1} needs a name`); });
    if (s.type === "image_gallery") s.content.images.forEach((p, i) => { const e = imageError(p.url); if (e) add(s.id, `Image ${i + 1}: ${e}`); });
    if (s.type === "features") s.content.items.forEach((p, i) => { if (!p.title.trim()) add(s.id, `Feature ${i + 1} needs a title`); });
    if (s.type === "services") s.content.items.forEach((p, i) => { if (!p.title.trim()) add(s.id, `Service ${i + 1} needs a title`); });
    if (s.type === "faq") s.content.items.forEach((p, i) => { if (!p.question.trim()) add(s.id, `Question ${i + 1} is empty`); });
    if (s.type === "testimonials") s.content.items.forEach((p, i) => { if (!p.quote.trim() || !p.author.trim()) add(s.id, `Testimonial ${i + 1} needs a quote and an author`); });
    for (const key of ["background_color", "text_color"] as const) {
      const v = s.style[key];
      if (v && !isHex(v)) add(s.id, "Colors must look like #1a2b3c");
    }
  }
  return out;
}
