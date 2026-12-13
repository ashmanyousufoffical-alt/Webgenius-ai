import type { Section, SectionType } from "./siteSpec";

export const SECTION_LABEL: Record<SectionType, string> = {
  navbar: "Menu bar", hero: "Hero", about: "About", features: "Features", services: "Services",
  product_gallery: "Products", image_gallery: "Image gallery", testimonials: "Testimonials",
  pricing: "Pricing", faq: "FAQ", contact: "Contact", cta: "Call to action", footer: "Footer",
};

export const SECTION_HELP: Record<SectionType, string> = {
  navbar: "Logo name and menu links", hero: "Big headline at the top", about: "Tell your story",
  features: "Icons with short points", services: "What you offer, with prices", product_gallery: "Items you sell",
  image_gallery: "A grid of pictures", testimonials: "What customers say", pricing: "Plans and prices",
  faq: "Common questions", contact: "Email, phone, address", cta: "A final nudge to act", footer: "Links and copyright",
};

export const ADDABLE: SectionType[] = [
  "hero", "about", "features", "services", "product_gallery", "image_gallery", "testimonials",
  "pricing", "faq", "contact", "cta", "navbar", "footer",
];

const STYLE = { padding_y: "md", align: "left" } as const;

export function newId(type: string, taken: Set<string>): string {
  for (let i = 0; i < 50; i++) {
    const id = `${type.replace(/_/g, "-")}-${Math.random().toString(36).slice(2, 7)}`;
    if (!taken.has(id)) return id;
  }
  return `${type}-${Date.now().toString(36)}`;
}

/** A valid, honest starter section. Placeholder wording is clearly marked as such. */
export function createSection(type: SectionType, taken: Set<string>): Section {
  const id = newId(type, taken);
  const base = { id, variant: "a" as const, style: { ...STYLE } };
  switch (type) {
    case "navbar": return { ...base, type, content: { brand: "Your brand", links: [], cta: null } };
    case "hero": return { ...base, type, content: { heading: "Your headline", subheading: "Say what you do in one sentence.", cta_primary: null, cta_secondary: null, image_url: null } };
    case "about": return { ...base, type, content: { heading: "About us", body: "Tell visitors who you are and why you do this.", image_url: null } };
    case "features": return { ...base, type, content: { heading: "Why choose us", subheading: "", items: [{ title: "First point", text: "Describe it here.", icon: "sparkles" }] } };
    case "services": return { ...base, type, content: { heading: "Our services", subheading: "", items: [{ title: "Service name", text: "Describe it here.", price: "" }] } };
    case "product_gallery": return { ...base, type, content: { heading: "Our products", subheading: "", items: [{ name: "Product name", description: "", price: "", image_url: null }] } };
    case "image_gallery": return { ...base, type, content: { heading: "Gallery", images: [{ alt: "Describe the picture", url: null }] } };
    case "testimonials": return { ...base, type, content: { heading: "What customers say", items: [{ quote: "Add a real customer quote here.", author: "Customer name", role: "" }] } };
    case "pricing": return { ...base, type, content: { heading: "Pricing", subheading: "", plans: [{ name: "Plan name", price: "Contact us", period: "", features: ["What is included"], cta_label: "Get in touch", cta_href: "#", highlighted: false }] } };
    case "faq": return { ...base, type, content: { heading: "Questions", items: [{ question: "Your question?", answer: "Your answer." }] } };
    case "contact": return { ...base, type, content: { heading: "Contact us", text: "", email: "", phone: "", address: "", whatsapp: "" } };
    case "cta": return { ...base, type, content: { heading: "Ready to get started?", text: "", button: { label: "Get in touch", href: "#" } } };
    case "footer": return { ...base, type, content: { brand: "Your brand", text: "", links: [] } };
  }
}

/** Copy with a fresh id. */
export function cloneSection(s: Section, taken: Set<string>): Section {
  const copy = JSON.parse(JSON.stringify(s)) as Section;
  copy.id = newId(s.type, taken);
  return copy;
}
