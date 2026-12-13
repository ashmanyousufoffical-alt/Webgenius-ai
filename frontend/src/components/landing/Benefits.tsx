import { Check } from "lucide-react";

import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const benefits = [
  "No coding needed to build and edit a site",
  "Free to run: open-source tools and local AI",
  "No paid API keys or required hosting",
  "Export code that works without WebGenius AI",
  "Predictable results from a validated component library",
  "Your data stays on your machine",
];

export function Benefits() {
  return (
    <section className="bg-slate-100/60 py-20">
      <Container>
        <SectionHeading eyebrow="Benefits" title="Why people choose WebGenius AI" />
        <ul className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2">
          {benefits.map((b) => (
            <li key={b} className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                <Check aria-hidden className="h-4 w-4" />
              </span>
              <span className="text-slate-800">{b}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
