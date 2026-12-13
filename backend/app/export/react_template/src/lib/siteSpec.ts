/** TypeScript mirror of the backend website spec (backend/app/ai/spec.py). */

export type Variant = "a" | "b" | "c";

export interface SiteLinkData {
  label: string;
  href: string;
}

export interface SectionStyle {
  background_color?: string | null;
  text_color?: string | null;
  padding_y: "sm" | "md" | "lg";
  align: "left" | "center";
}

export type IconName =
  | "sparkles"
  | "heart"
  | "shield"
  | "zap"
  | "star"
  | "clock"
  | "leaf"
  | "truck"
  | "users"
  | "award";

interface Base<T extends string, C> {
  id: string;
  type: T;
  variant: Variant;
  style: SectionStyle;
  content: C;
}

export type NavbarSection = Base<"navbar", { brand: string; links: SiteLinkData[]; cta?: SiteLinkData | null }>;
export type HeroSection = Base<
  "hero",
  {
    heading: string;
    subheading: string;
    cta_primary?: SiteLinkData | null;
    cta_secondary?: SiteLinkData | null;
    image_url?: string | null;
  }
>;
export type AboutSection = Base<"about", { heading: string; body: string; image_url?: string | null }>;
export type FeaturesSection = Base<
  "features",
  { heading: string; subheading: string; items: { title: string; text: string; icon: IconName }[] }
>;
export type ServicesSection = Base<
  "services",
  { heading: string; subheading: string; items: { title: string; text: string; price: string }[] }
>;
export type ProductGallerySection = Base<
  "product_gallery",
  {
    heading: string;
    subheading: string;
    items: { name: string; description: string; price: string; image_url?: string | null }[];
  }
>;
export type ImageGallerySection = Base<
  "image_gallery",
  { heading: string; images: { alt: string; url?: string | null }[] }
>;
export type TestimonialsSection = Base<
  "testimonials",
  { heading: string; items: { quote: string; author: string; role: string }[] }
>;
export type PricingSection = Base<
  "pricing",
  {
    heading: string;
    subheading: string;
    plans: {
      name: string;
      price: string;
      period: string;
      features: string[];
      cta_label: string;
      cta_href: string;
      highlighted: boolean;
    }[];
  }
>;
export type FaqSection = Base<"faq", { heading: string; items: { question: string; answer: string }[] }>;
export type ContactSection = Base<
  "contact",
  { heading: string; text: string; email: string; phone: string; address: string; whatsapp: string }
>;
export type CtaSection = Base<"cta", { heading: string; text: string; button: SiteLinkData }>;
export type FooterSection = Base<"footer", { brand: string; text: string; links: SiteLinkData[] }>;

export type Section =
  | NavbarSection
  | HeroSection
  | AboutSection
  | FeaturesSection
  | ServicesSection
  | ProductGallerySection
  | ImageGallerySection
  | TestimonialsSection
  | PricingSection
  | FaqSection
  | ContactSection
  | CtaSection
  | FooterSection;

export type SectionType = Section["type"];

export interface Theme {
  primary: string;
  background: string;
  text: string;
  font: "sans" | "serif" | "rounded" | "mono";
}

export const DEFAULT_THEME: Theme = {
  primary: "#6d28d9",
  background: "#ffffff",
  text: "#1e293b",
  font: "sans",
};

export interface SitePage {
  id: number;
  title: string;
  slug: string;
  sections: Section[];
}

const KNOWN_TYPES = new Set<string>([
  "navbar", "hero", "about", "features", "services", "product_gallery", "image_gallery",
  "testimonials", "pricing", "faq", "contact", "cta", "footer",
]);

/** Pull the section list out of a page's stored content. The server has already validated it. */
export function sectionsOf(content: { sections?: unknown } | null | undefined): Section[] {
  const list = content?.sections;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (s): s is Section => typeof s === "object" && s !== null && KNOWN_TYPES.has((s as { type?: string }).type ?? ""),
  );
}

/** Theme from a project, tolerating missing or partial data. */
export function themeOf(raw: Record<string, string> | null | undefined): Theme {
  return { ...DEFAULT_THEME, ...(raw ?? {}) } as Theme;
}
