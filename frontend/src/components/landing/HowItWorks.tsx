import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const steps = [
  {
    title: "Describe your website",
    text: "Enter your business name, type, colors, style and the sections you need, or start from an example prompt.",
  },
  {
    title: "Generate with AI",
    text: "The AI drafts a structured site specification that is validated before anything is shown.",
  },
  {
    title: "Edit visually",
    text: "Reorder sections, change content and styling, and preview on every screen size.",
  },
  {
    title: "Export and publish",
    text: "Download a ZIP of clean code that works on its own, ready for any hosting you choose.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-slate-100/60 py-20">
      <Container>
        <SectionHeading eyebrow="How it works" title="Four steps from prompt to published" />
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
