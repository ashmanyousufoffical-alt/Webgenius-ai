import type {
  FaqSection, FeaturesSection, ImageGallerySection, PricingSection, ProductGallerySection,
  ServicesSection, TestimonialsSection,
} from "@/lib/siteSpec";

import { HrefInput, ListEditor, SelectInput, TextArea, TextInput } from "../fields";
import { ImageUrlInput } from "./basic";

type P<S extends { content: unknown }> = { c: S["content"]; patch: (p: Partial<S["content"]>) => void };

const Heading = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <TextInput label="Heading" value={value} maxLength={120} onChange={onChange} error={value.trim() ? null : "Heading can't be empty"} />
);
const Sub = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <TextArea label="Short text under the heading" rows={2} value={value} maxLength={400} onChange={onChange} />
);

const ICONS = ["sparkles", "heart", "shield", "zap", "star", "clock", "leaf", "truck", "users", "award"] as const;

export function FeaturesForm({ c, patch }: P<FeaturesSection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <Sub value={c.subheading} onChange={(subheading) => patch({ subheading })} />
      <ListEditor label="Points" items={c.items} max={12} itemName="Point" onChange={(items) => patch({ items })}
        makeItem={() => ({ title: "New point", text: "", icon: "sparkles" as const })}
        render={(it, set) => (
          <>
            <TextInput label="Title" value={it.title} maxLength={120} onChange={(title) => set({ ...it, title })} error={it.title.trim() ? null : "Enter a title"} />
            <TextArea label="Text" rows={2} value={it.text} maxLength={400} onChange={(text) => set({ ...it, text })} />
            <SelectInput label="Icon" value={it.icon} onChange={(icon) => set({ ...it, icon })} options={ICONS.map((v) => ({ value: v, label: v }))} />
          </>
        )} />
    </>
  );
}

export function ServicesForm({ c, patch }: P<ServicesSection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <Sub value={c.subheading} onChange={(subheading) => patch({ subheading })} />
      <ListEditor label="Services" items={c.items} max={12} itemName="Service" onChange={(items) => patch({ items })}
        makeItem={() => ({ title: "New service", text: "", price: "" })}
        render={(it, set) => (
          <>
            <TextInput label="Name" value={it.title} maxLength={120} onChange={(title) => set({ ...it, title })} error={it.title.trim() ? null : "Enter a name"} />
            <TextArea label="Description" rows={2} value={it.text} maxLength={400} onChange={(text) => set({ ...it, text })} />
            <TextInput label="Price" value={it.price} maxLength={30} placeholder="e.g. From Rs 500" onChange={(price) => set({ ...it, price })} />
          </>
        )} />
    </>
  );
}

export function ProductGalleryForm({ c, patch }: P<ProductGallerySection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <Sub value={c.subheading} onChange={(subheading) => patch({ subheading })} />
      <ListEditor label="Products" items={c.items} max={12} itemName="Product" onChange={(items) => patch({ items })}
        makeItem={() => ({ name: "New product", description: "", price: "", image_url: null })}
        render={(it, set) => (
          <>
            <TextInput label="Name" value={it.name} maxLength={120} onChange={(name) => set({ ...it, name })} error={it.name.trim() ? null : "Enter a name"} />
            <TextArea label="Description" rows={2} value={it.description} maxLength={400} onChange={(description) => set({ ...it, description })} />
            <TextInput label="Price" value={it.price} maxLength={30} onChange={(price) => set({ ...it, price })} />
            <ImageUrlInput value={it.image_url} onChange={(image_url) => set({ ...it, image_url })} />
          </>
        )} />
    </>
  );
}

export function ImageGalleryForm({ c, patch }: P<ImageGallerySection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <ListEditor label="Pictures" items={c.images} max={12} itemName="Picture" onChange={(images) => patch({ images })}
        makeItem={() => ({ alt: "", url: null })}
        render={(it, set) => (
          <>
            <TextInput label="Description (for screen readers)" value={it.alt} maxLength={120} onChange={(alt) => set({ ...it, alt })} />
            <ImageUrlInput value={it.url} onChange={(url) => set({ ...it, url })} />
          </>
        )} />
    </>
  );
}

export function TestimonialsForm({ c, patch }: P<TestimonialsSection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Only add quotes from real customers who agreed to be quoted.</p>
      <ListEditor label="Testimonials" items={c.items} max={8} itemName="Testimonial" onChange={(items) => patch({ items })}
        makeItem={() => ({ quote: "", author: "", role: "" })}
        render={(it, set) => (
          <>
            <TextArea label="Quote" rows={3} value={it.quote} maxLength={400} onChange={(quote) => set({ ...it, quote })} error={it.quote.trim() ? null : "Enter the quote"} />
            <TextInput label="Name" value={it.author} maxLength={120} onChange={(author) => set({ ...it, author })} error={it.author.trim() ? null : "Enter a name"} />
            <TextInput label="Role or place" value={it.role} maxLength={120} onChange={(role) => set({ ...it, role })} />
          </>
        )} />
    </>
  );
}

export function PricingForm({ c, patch }: P<PricingSection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <Sub value={c.subheading} onChange={(subheading) => patch({ subheading })} />
      <ListEditor label="Plans" items={c.plans} max={4} itemName="Plan" onChange={(plans) => patch({ plans })}
        makeItem={() => ({ name: "New plan", price: "Contact us", period: "", features: [], cta_label: "Get in touch", cta_href: "#", highlighted: false })}
        render={(p, set) => (
          <>
            <TextInput label="Plan name" value={p.name} maxLength={120} onChange={(name) => set({ ...p, name })} error={p.name.trim() ? null : "Enter a name"} />
            <div className="grid grid-cols-2 gap-2">
              <TextInput label="Price" value={p.price} maxLength={30} onChange={(price) => set({ ...p, price })} />
              <TextInput label="Per" value={p.period} maxLength={30} placeholder="month" onChange={(period) => set({ ...p, period })} />
            </div>
            <TextArea label="What is included (one per line)" rows={4} value={p.features.join("\n")}
              hint="Up to 8 lines."
              onChange={(v) => set({ ...p, features: v.split("\n").slice(0, 8).map((l) => l.slice(0, 120)) })} />
            <TextInput label="Button text" value={p.cta_label} maxLength={60} onChange={(cta_label) => set({ ...p, cta_label })} error={p.cta_label.trim() ? null : "Enter some text"} />
            <HrefInput label="Button links to" value={p.cta_href} onChange={(cta_href) => set({ ...p, cta_href })} />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={p.highlighted} onChange={(e) => set({ ...p, highlighted: e.target.checked })} />
              Highlight this plan
            </label>
          </>
        )} />
    </>
  );
}

export function FaqForm({ c, patch }: P<FaqSection>) {
  return (
    <>
      <Heading value={c.heading} onChange={(heading) => patch({ heading })} />
      <ListEditor label="Questions" items={c.items} max={12} itemName="Question" onChange={(items) => patch({ items })}
        makeItem={() => ({ question: "New question?", answer: "" })}
        render={(it, set) => (
          <>
            <TextInput label="Question" value={it.question} maxLength={120} onChange={(question) => set({ ...it, question })} error={it.question.trim() ? null : "Enter a question"} />
            <TextArea label="Answer" rows={3} value={it.answer} maxLength={400} onChange={(answer) => set({ ...it, answer })} />
          </>
        )} />
    </>
  );
}
