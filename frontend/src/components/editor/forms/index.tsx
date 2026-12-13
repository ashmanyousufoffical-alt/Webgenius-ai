import type { Section } from "@/lib/siteSpec";

import { AboutForm, ContactForm, CtaForm, FooterForm, HeroForm, NavbarForm } from "./basic";
import {
  FaqForm, FeaturesForm, ImageGalleryForm, PricingForm, ProductGalleryForm, ServicesForm, TestimonialsForm,
} from "./lists";

/** The right form for a section's content. `patch` merges changes into that content. */
export function ContentForm({ section, patch }: { section: Section; patch: (p: Record<string, unknown>) => void }) {
  // `patch` is untyped here; each form only ever sends keys that exist on its own content type.
  const p = patch as never;
  switch (section.type) {
    case "navbar": return <NavbarForm c={section.content} patch={p} />;
    case "hero": return <HeroForm c={section.content} patch={p} />;
    case "about": return <AboutForm c={section.content} patch={p} />;
    case "features": return <FeaturesForm c={section.content} patch={p} />;
    case "services": return <ServicesForm c={section.content} patch={p} />;
    case "product_gallery": return <ProductGalleryForm c={section.content} patch={p} />;
    case "image_gallery": return <ImageGalleryForm c={section.content} patch={p} />;
    case "testimonials": return <TestimonialsForm c={section.content} patch={p} />;
    case "pricing": return <PricingForm c={section.content} patch={p} />;
    case "faq": return <FaqForm c={section.content} patch={p} />;
    case "contact": return <ContactForm c={section.content} patch={p} />;
    case "cta": return <CtaForm c={section.content} patch={p} />;
    case "footer": return <FooterForm c={section.content} patch={p} />;
    default: return null;
  }
}
