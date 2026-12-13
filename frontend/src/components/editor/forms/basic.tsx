import type {
  AboutSection, ContactSection, CtaSection, FooterSection, HeroSection, NavbarSection,
} from "@/lib/siteSpec";
import { imageError } from "@/lib/validate";

import { LinkFields, ListEditor, TextArea, TextInput, HrefInput } from "../fields";

type P<S extends { content: unknown }> = { c: S["content"]; patch: (p: Partial<S["content"]>) => void };

export function NavbarForm({ c, patch }: P<NavbarSection>) {
  return (
    <>
      <TextInput label="Brand name" value={c.brand} maxLength={120} onChange={(brand) => patch({ brand })}
        error={c.brand.trim() ? null : "Brand name can't be empty"} />
      <ListEditor label="Menu links" items={c.links} max={8} itemName="Link" onChange={(links) => patch({ links })}
        makeItem={() => ({ label: "Link", href: "#" })}
        render={(l, set) => (
          <>
            <TextInput label="Text" value={l.label} maxLength={60} onChange={(label) => set({ ...l, label })} error={l.label.trim() ? null : "Enter some text"} />
            <HrefInput value={l.href} onChange={(href) => set({ ...l, href })} />
          </>
        )} />
      <LinkFields label="Menu button" optional value={c.cta} onChange={(cta) => patch({ cta })} />
    </>
  );
}

export function HeroForm({ c, patch }: P<HeroSection>) {
  return (
    <>
      <TextInput label="Headline" value={c.heading} maxLength={120} onChange={(heading) => patch({ heading })} error={c.heading.trim() ? null : "Headline can't be empty"} />
      <TextArea label="Sub-headline" value={c.subheading} maxLength={400} onChange={(subheading) => patch({ subheading })} />
      <LinkFields label="Main button" optional value={c.cta_primary} onChange={(cta_primary) => patch({ cta_primary })} />
      <LinkFields label="Second button" optional value={c.cta_secondary} onChange={(cta_secondary) => patch({ cta_secondary })} />
      <ImageUrlInput value={c.image_url} onChange={(image_url) => patch({ image_url })} />
    </>
  );
}

export function AboutForm({ c, patch }: P<AboutSection>) {
  return (
    <>
      <TextInput label="Heading" value={c.heading} maxLength={120} onChange={(heading) => patch({ heading })} error={c.heading.trim() ? null : "Heading can't be empty"} />
      <TextArea label="Text" rows={6} value={c.body} maxLength={2000} hint="Leave a blank line between paragraphs." onChange={(body) => patch({ body })} />
      <ImageUrlInput value={c.image_url} onChange={(image_url) => patch({ image_url })} />
    </>
  );
}

export function ContactForm({ c, patch }: P<ContactSection>) {
  return (
    <>
      <TextInput label="Heading" value={c.heading} maxLength={120} onChange={(heading) => patch({ heading })} error={c.heading.trim() ? null : "Heading can't be empty"} />
      <TextArea label="Short text" value={c.text} maxLength={400} onChange={(text) => patch({ text })} />
      <TextInput label="Email" type="email" value={c.email} maxLength={120} placeholder="you@example.com" onChange={(email) => patch({ email })} />
      <TextInput label="Phone" type="tel" value={c.phone} maxLength={30} placeholder="+92 300 0000000" onChange={(phone) => patch({ phone })} />
      <TextInput label="WhatsApp number" value={c.whatsapp} maxLength={30} placeholder="+92 300 0000000" hint="Adds a chat link. Include the country code."
        onChange={(whatsapp) => patch({ whatsapp })} />
      <TextArea label="Address" value={c.address} maxLength={400} onChange={(address) => patch({ address })} />
    </>
  );
}

export function CtaForm({ c, patch }: P<CtaSection>) {
  return (
    <>
      <TextInput label="Heading" value={c.heading} maxLength={120} onChange={(heading) => patch({ heading })} error={c.heading.trim() ? null : "Heading can't be empty"} />
      <TextArea label="Text" value={c.text} maxLength={400} onChange={(text) => patch({ text })} />
      <LinkFields label="Button" value={c.button} onChange={(button) => button && patch({ button })} />
    </>
  );
}

export function FooterForm({ c, patch }: P<FooterSection>) {
  return (
    <>
      <TextInput label="Brand name" value={c.brand} maxLength={120} onChange={(brand) => patch({ brand })} error={c.brand.trim() ? null : "Brand name can't be empty"} />
      <TextArea label="Text" value={c.text} maxLength={400} hint="For example your copyright line." onChange={(text) => patch({ text })} />
      <ListEditor label="Links" items={c.links} max={8} itemName="Link" onChange={(links) => patch({ links })}
        makeItem={() => ({ label: "Link", href: "#" })}
        render={(l, set) => (
          <>
            <TextInput label="Text" value={l.label} maxLength={60} onChange={(label) => set({ ...l, label })} error={l.label.trim() ? null : "Enter some text"} />
            <HrefInput value={l.href} onChange={(href) => set({ ...l, href })} />
          </>
        )} />
    </>
  );
}

export function ImageUrlInput({ value, onChange, label = "Image address" }: { value: string | null | undefined; onChange: (v: string | null) => void; label?: string }) {
  return (
    <TextInput label={label} value={value ?? ""} maxLength={500} placeholder="https://…" error={imageError(value)}
      hint="Optional. Leave empty to show a soft placeholder. Image uploads come in a later phase."
      onChange={(v) => onChange(v.trim() === "" ? null : v.trim())} />
  );
}
