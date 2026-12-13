import { Cpu, Download, Layers, MousePointerClick, ShieldCheck, Smartphone } from "lucide-react";

import { IS_STATIC } from "@/static/mode";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const features = [
  {
    icon: Cpu,
    title: IS_STATIC ? "Sample generator, or real AI locally" : "Local AI generation",
    text: IS_STATIC
      ? "This online edition drafts sites from ready-made sample text (it is not AI). Run WebGenius AI on your own computer with Ollama for real local AI."
      : "Runs on Ollama on your own machine. No paid API key and no data sent to third parties.",
  },
  {
    icon: Layers,
    title: "Approved components",
    text: "AI outputs a validated JSON spec rendered with a fixed component library, never arbitrary code.",
  },
  {
    icon: MousePointerClick,
    title: "Visual editor",
    text: "Drag sections into order, edit text, colors, fonts and spacing, with undo and redo.",
  },
  {
    icon: Smartphone,
    title: "Responsive previews",
    text: "Check desktop, tablet and mobile views while you edit.",
  },
  {
    icon: Download,
    title: "Real code export",
    text: "Download a standalone HTML/CSS/JS site or React project as a ZIP, with a README.",
  },
  {
    icon: ShieldCheck,
    title: "Your projects stay yours",
    text: IS_STATIC
      ? "Your websites are stored only in your browser. Nothing is uploaded, and you can download a backup any time."
      : "Secure accounts, per-user project access, and safe previews by design.",
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 py-20">
      <Container>
        <SectionHeading
          eyebrow="Features"
          title="Everything you need to go from idea to site"
          subtitle="A focused toolset: generate, edit, preview and export."
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
