import type { BusinessType, DesignStyle } from "@/lib/api";

export interface Preset {
  type: BusinessType;
  label: string;
  description: string;
  colors: string;
  style: DesignStyle;
  pages: string[];
}

/** One-click starting points for the website categories. Everything stays editable. */
export const PRESETS: Preset[] = [
  {
    type: "business",
    label: "Business",
    description: "A professional website for a local business with our services, our story and how to contact us.",
    colors: "blue and white",
    style: "professional",
    pages: ["About", "Contact"],
  },
  {
    type: "bakery",
    label: "Bakery",
    description:
      "A modern bakery website with a hero section, product gallery, about section, testimonials, contact information and WhatsApp ordering.",
    colors: "purple and cream",
    style: "modern",
    pages: ["About", "Contact"],
  },
  {
    type: "restaurant",
    label: "Restaurant",
    description: "A warm restaurant website with our menu, our story, opening hours and table booking details.",
    colors: "red and cream",
    style: "elegant",
    pages: ["Products", "Contact"],
  },
  {
    type: "portfolio",
    label: "Portfolio",
    description: "A clean portfolio to show my best projects, explain what I do and let clients contact me.",
    colors: "teal and white",
    style: "minimal",
    pages: ["About", "Contact"],
  },
  {
    type: "agency",
    label: "Agency",
    description: "A bold website for a creative agency: our services, case studies, team and a way to start a project.",
    colors: "purple and white",
    style: "bold",
    pages: ["Services", "About", "Contact"],
  },
  {
    type: "ecommerce",
    label: "E-commerce",
    description: "An online store front page that shows featured products, why customers trust us, delivery and returns.",
    colors: "pink and white",
    style: "modern",
    pages: ["Products", "FAQ", "Contact"],
  },
  {
    type: "education",
    label: "Education",
    description: "A website for an academy with our courses, teachers, plans and answers to common questions.",
    colors: "blue and cream",
    style: "professional",
    pages: ["About", "Pricing", "FAQ", "Contact"],
  },
  {
    type: "blog",
    label: "Blog",
    description: "A personal blog about things I am learning, with an about section and a way to get in touch.",
    colors: "gray and white",
    style: "minimal",
    pages: ["About", "Contact"],
  },
  {
    type: "personal",
    label: "Personal",
    description: "A friendly personal website that introduces me, what I do and how to reach me.",
    colors: "green and cream",
    style: "playful",
    pages: ["About", "Contact"],
  },
];

export const EXAMPLE_PROMPTS = [
  "Create a modern bakery website with a purple and cream color palette, a hero section, product gallery, about section, testimonials, contact information, and WhatsApp ordering.",
  "A calm, minimal portfolio for a freelance photographer with a gallery, a short bio and a contact form.",
  "A friendly website for a neighbourhood coding academy with courses, pricing plans and an FAQ.",
  "A bold landing page for a small digital marketing agency with services and a call to action.",
];

export const PAGE_OPTIONS = ["About", "Services", "Products", "Gallery", "Pricing", "FAQ", "Contact"];

export const SECTION_OPTIONS: { value: string; label: string }[] = [
  { value: "hero", label: "Hero" },
  { value: "about", label: "About" },
  { value: "features", label: "Features" },
  { value: "services", label: "Services" },
  { value: "product_gallery", label: "Product gallery" },
  { value: "image_gallery", label: "Image gallery" },
  { value: "testimonials", label: "Testimonials" },
  { value: "pricing", label: "Pricing" },
  { value: "faq", label: "FAQ" },
  { value: "cta", label: "Call to action" },
  { value: "contact", label: "Contact" },
];

export const SECTION_LABELS: Record<string, string> = {
  navbar: "Navigation bar",
  footer: "Footer",
  ...Object.fromEntries(SECTION_OPTIONS.map((o) => [o.value, o.label])),
};

export const STYLE_OPTIONS: { value: DesignStyle; label: string }[] = [
  { value: "modern", label: "Modern" },
  { value: "minimal", label: "Minimal" },
  { value: "elegant", label: "Elegant" },
  { value: "playful", label: "Playful" },
  { value: "bold", label: "Bold" },
  { value: "professional", label: "Professional" },
];
