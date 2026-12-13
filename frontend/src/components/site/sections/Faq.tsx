import { ChevronDown } from "lucide-react";

import type { FaqSection } from "@/lib/siteSpec";

import { SectionHeader, SectionShell, Wrap } from "../ui";

export function Faq({ section }: { section: FaqSection }) {
  const { heading, items } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} center={center} />
        {v === "c" ? (
          <dl className="grid grid-cols-1 gap-6 text-left md:grid-cols-2">
            {items.map((it, i) => (
              <div key={i} className="wg-card p-5">
                <dt className="font-semibold">{it.question}</dt>
                <dd className="wg-muted mt-2">{it.answer}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className={`mx-auto max-w-3xl text-left ${v === "b" ? "divide-y wg-divider" : "space-y-3"}`}>
            {items.map((it, i) => (
              <details key={i} className={`group ${v === "a" ? "wg-card px-5 py-4" : "py-4"}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {it.question}
                  <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="wg-muted mt-3">{it.answer}</p>
              </details>
            ))}
          </div>
        )}
      </Wrap>
    </SectionShell>
  );
}
