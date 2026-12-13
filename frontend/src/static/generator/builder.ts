/** Turns a request + copy deck into a complete, validated site: port of backend/app/ai/builder.py. */
import type { Section } from "@/lib/siteSpec";
import { CANONICAL_ORDER, parseWebsite, type WebsiteSpec } from "../spec";
import { type CopyDeck, defaultPrimary, ensureContrast, parseColors } from "./texts";
import type { GenerationInput } from "./input";

const DEFAULT_SECTIONS: Record<string, string[]> = {
  bakery: ["hero", "about", "product_gallery", "testimonials", "contact"],
  restaurant: ["hero", "about", "product_gallery", "testimonials", "contact"],
  portfolio: ["hero", "about", "image_gallery", "services", "contact"],
  agency: ["hero", "services", "about", "testimonials", "cta", "contact"],
  ecommerce: ["hero", "product_gallery", "features", "testimonials", "faq", "contact"],
  education: ["hero", "about", "features", "pricing", "faq", "contact"],
  business: ["hero", "about", "services", "testimonials", "contact"],
  blog: ["hero", "about", "features", "contact"],
  personal: ["hero", "about", "services", "contact"],
  other: ["hero", "about", "features", "contact"],
};

const NAV_LABELS: Record<string, string> = {
  about: "About", features: "Features", services: "Services", product_gallery: "Products",
  image_gallery: "Gallery", testimonials: "Reviews", pricing: "Pricing", faq: "FAQ", contact: "Contact",
};

const PAGE_RULES: [string[], string[]][] = [
  [["about", "story", "team"], ["about", "testimonials"]],
  [["contact", "reach", "visit"], ["contact"]],
  [["menu", "product", "shop", "store", "catalog", "catalogue"], ["product_gallery"]],
  [["service", "what we do", "offer"], ["services"]],
  [["pricing", "plan", "price"], ["pricing"]],
  [["faq", "question", "help"], ["faq"]],
  [["gallery", "portfolio", "work", "photo"], ["image_gallery"]],
];
const HOME_NAMES = new Set(["home", "homepage", "landing", "index"]);
const ICON_CYCLE = ["sparkles", "heart", "shield", "zap", "star", "clock", "leaf", "award"];

const cps = (s: string, n: number) => Array.from(s).slice(0, n).join("");

export function slugify(text: string): string {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug.slice(0, 60) || "page";
}

function pagePlan(titles: string[]): [string, string][] {
  const cleaned = titles.filter((t) => t.trim());
  if (!cleaned.length || !HOME_NAMES.has(cleaned[0].toLowerCase())) cleaned.unshift("Home");
  const plan: [string, string][] = [];
  const seen = new Set<string>();
  const seenTitles = new Set<string>();
  cleaned.forEach((title, i) => {
    if (i > 0 && seenTitles.has(title.toLowerCase())) return;
    seenTitles.add(title.toLowerCase());
    let slug: string;
    if (i === 0) slug = "home";
    else {
      const base = slugify(title);
      if (base === "home") return;
      slug = base;
      let n = 2;
      while (seen.has(slug)) {
        slug = `${base}-${n}`;
        n += 1;
      }
    }
    seen.add(slug);
    plan.push([i === 0 ? "Home" : title, slug]);
  });
  return plan.slice(0, 6);
}

function extraPageSections(title: string): string[] {
  const low = title.toLowerCase();
  for (const [keywords, sections] of PAGE_RULES) if (keywords.some((k) => low.includes(k))) return sections;
  return ["about", "cta"];
}

function heading(type: string, name: string): string {
  const h: Record<string, string> = {
    about: `About ${name}`, features: "Why choose us", services: "What we do", product_gallery: "Our favourites",
    image_gallery: "Gallery", testimonials: "What people say", pricing: "Plans", faq: "Frequently asked questions",
    contact: "Get in touch",
  };
  return h[type];
}

type Link = { label: string; href: string };
interface Ctx {
  req: GenerationInput;
  deck: CopyDeck;
  navLinks: Link[];
  contactRef: string | null;
  wantsWhatsapp: boolean;
  footerLinks: Link[];
  warnings: string[];
}

function buildSection(type: string, id: string, x: Ctx): Record<string, unknown> {
  const name = x.req.business_name;
  const { deck } = x;
  let content: Record<string, unknown>;
  switch (type) {
    case "navbar":
      content = { brand: name, links: x.navLinks };
      if (x.contactRef) content.cta = { label: cps(deck.cta_text, 60), href: x.contactRef };
      break;
    case "hero": {
      const label = x.wantsWhatsapp ? "Order on WhatsApp" : cps(deck.cta_text, 60);
      content = { heading: deck.tagline, subheading: deck.subtitle };
      if (x.contactRef) content.cta_primary = { label, href: x.contactRef };
      break;
    }
    case "about":
      content = { heading: cps(heading("about", name), 120), body: deck.about };
      break;
    case "features":
      content = {
        heading: heading("features", name),
        items: deck.items.map((it, i) => ({ title: it.title, text: it.text, icon: ICON_CYCLE[i % ICON_CYCLE.length] })),
      };
      break;
    case "services":
      content = { heading: heading("services", name), items: deck.items.map((it) => ({ title: it.title, text: it.text })) };
      break;
    case "product_gallery":
      content = {
        heading: heading("product_gallery", name),
        items: deck.products.map((p) => ({ name: p.name, description: p.description, price: p.price })),
      };
      x.warnings.push("Product names and descriptions are sample content. Replace them with your own.");
      break;
    case "image_gallery":
      content = {
        heading: heading("image_gallery", name),
        images: [...deck.products.map((p) => ({ alt: p.name })), { alt: "Gallery image" }, { alt: "Gallery image" }, { alt: "Gallery image" }],
      };
      x.warnings.push("The gallery has image placeholders. Add your own images in the editor.");
      break;
    case "testimonials":
      content = {
        heading: heading("testimonials", name),
        items: [0, 1].map(() => ({
          quote: "Replace this with a real quote from one of your customers.",
          author: "Sample customer",
          role: "Replace before publishing",
        })),
      };
      x.warnings.push("Testimonials are placeholders, not real reviews. Replace them with real customer quotes before publishing.");
      break;
    case "pricing": {
      const plans = [
        { name: "Basic", features: ["Core features", "Email support"] },
        { name: "Standard", features: ["Everything in Basic", "Priority support"], highlighted: true },
        { name: "Premium", features: ["Everything in Standard", "Custom options"] },
      ];
      content = {
        heading: heading("pricing", name),
        plans: plans.map((p) => ({ ...p, price: "Contact us", cta_label: "Get in touch", cta_href: x.contactRef ?? "#" })),
      };
      x.warnings.push("Pricing plans are placeholders. Add your real plans and prices.");
      break;
    }
    case "faq":
      content = { heading: heading("faq", name), items: deck.faqs.map((f) => ({ question: f.question, answer: f.answer })) };
      break;
    case "contact":
      content = { heading: heading("contact", name), text: "We would love to hear from you." };
      x.warnings.push(
        "Contact details are empty on purpose. Add your real email, phone and address" +
          (x.wantsWhatsapp ? ", and your WhatsApp number." : "."),
      );
      break;
    case "cta":
      content = {
        heading: cps(`Ready to work with ${name}?`, 120),
        text: deck.subtitle,
        button: { label: cps(deck.cta_text, 60), href: x.contactRef ?? "#" },
      };
      break;
    case "footer":
      content = { brand: name, text: `© ${name}. All rights reserved.`, links: x.footerLinks };
      break;
    default:
      throw new Error(`Unknown section type ${type}`);
  }
  const section: Record<string, unknown> = { id, type, content };
  if (type === "hero" || type === "cta" || type === "footer") section.style = type !== "footer" ? { align: "center" } : {};
  return section;
}

export function buildSite(req: GenerationInput, deck: CopyDeck): { spec: WebsiteSpec; warnings: string[] } {
  const warnings: string[] = [];
  const [wantedPrimary, wantedBg] = parseColors(req.colors);
  const primary = wantedPrimary || deck.primary_color || defaultPrimary(req.business_type);
  const background = wantedBg || deck.background_color || "#ffffff";
  const theme = {
    primary: ensureContrast(primary),
    background,
    text: "#1e293b",
    font: req.style === "elegant" ? "serif" : req.style === "playful" ? "rounded" : "sans",
  };

  const pages = pagePlan(req.pages);
  const multi = pages.length > 1;
  const wantsWhatsapp = `${req.description} ${req.instructions}`.toLowerCase().includes("whatsapp");

  let requested: string[] = req.sections.length ? [...req.sections] : [...(DEFAULT_SECTIONS[req.business_type] ?? DEFAULT_SECTIONS.other)];
  if (wantsWhatsapp && !requested.includes("contact")) requested = [...requested, "contact"];
  const homeSet = new Set([...requested, "navbar", "footer"]);
  const homeTypes = CANONICAL_ORDER.filter((t) => homeSet.has(t));

  const pageDicts = pages.map(([title, slug], i) => {
    const body = i === 0 ? homeTypes.filter((t) => t !== "navbar" && t !== "footer") : CANONICAL_ORDER.filter((t) => extraPageSections(title).includes(t));
    const types = ["navbar", ...body, "footer"];
    const counts: Record<string, number> = {};
    const planned = types.map((t) => {
      counts[t] = (counts[t] ?? 0) + 1;
      return [t, `${t}-${counts[t]}`] as [string, string];
    });
    let navLinks: Link[];
    let footerLinks: Link[];
    if (multi) {
      navLinks = pages.map(([t, s]) => ({ label: cps(t, 60), href: `page:${s}` })).slice(0, 8);
      footerLinks = navLinks;
    } else {
      navLinks = planned.filter(([t]) => t in NAV_LABELS).map(([t, sid]) => ({ label: NAV_LABELS[t], href: `#${sid}` })).slice(0, 6);
      footerLinks = [];
    }
    let contactRef: string | null = planned.find(([t]) => t === "contact")?.[1] ? `#${planned.find(([t]) => t === "contact")![1]}` : null;
    if (contactRef === null && multi) {
      const cp = pages.find(([t]) => t.toLowerCase().includes("contact"))?.[1];
      contactRef = cp ? `page:${cp}` : null;
    }
    const ctx: Ctx = { req, deck, navLinks, contactRef, wantsWhatsapp, footerLinks, warnings };
    const sections = planned.map(([t, sid]) => buildSection(t, sid, ctx));
    return { title, slug, sections };
  });

  const spec = parseWebsite({ theme, pages: pageDicts });
  return { spec, warnings: Array.from(new Set(warnings)) };
}

export type { Section };
