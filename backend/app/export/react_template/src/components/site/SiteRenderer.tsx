import type { CSSProperties } from "react";

import { type Section, type Theme } from "@/lib/siteSpec";

import { About } from "./sections/About";
import { Contact } from "./sections/Contact";
import { Cta } from "./sections/Cta";
import { Faq } from "./sections/Faq";
import { Features } from "./sections/Features";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";
import { ImageGallery } from "./sections/ImageGallery";
import { Navbar } from "./sections/Navbar";
import { Pricing } from "./sections/Pricing";
import { ProductGallery } from "./sections/ProductGallery";
import { Services } from "./sections/Services";
import { Testimonials } from "./sections/Testimonials";

const FONTS: Record<Theme["font"], string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace',
  rounded: 'ui-rounded, "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif',
};

export function SectionView({ section }: { section: Section }) {
  switch (section.type) {
    case "navbar": return <Navbar section={section} />;
    case "hero": return <Hero section={section} />;
    case "about": return <About section={section} />;
    case "features": return <Features section={section} />;
    case "services": return <Services section={section} />;
    case "product_gallery": return <ProductGallery section={section} />;
    case "image_gallery": return <ImageGallery section={section} />;
    case "testimonials": return <Testimonials section={section} />;
    case "pricing": return <Pricing section={section} />;
    case "faq": return <Faq section={section} />;
    case "contact": return <Contact section={section} />;
    case "cta": return <Cta section={section} />;
    case "footer": return <Footer section={section} />;
    default: return null; // unknown types are ignored, never rendered as HTML
  }
}

export function SiteRenderer({ sections, theme }: { sections: Section[]; theme: Theme }) {
  const vars = {
    "--wg-primary": theme.primary,
    "--wg-bg": theme.background,
    "--wg-text": theme.text,
    fontFamily: FONTS[theme.font] ?? FONTS.sans,
  } as CSSProperties;
  return (
    <div className="wg-site min-h-full" style={vars}>
      {sections.map((s) => <SectionView key={s.id} section={s} />)}
    </div>
  );
}
