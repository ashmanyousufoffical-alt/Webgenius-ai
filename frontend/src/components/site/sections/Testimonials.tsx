import type { TestimonialsSection } from "@/lib/siteSpec";

import { SectionHeader, SectionShell, Wrap } from "../ui";

export function Testimonials({ section }: { section: TestimonialsSection }) {
  const { heading, items } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} center={center} />
        {v === "b" ? (
          <div className="mx-auto max-w-3xl space-y-8">
            {items.map((it, i) => (
              <figure key={i} className="text-center">
                <blockquote className="text-xl font-medium md:text-2xl">“{it.quote}”</blockquote>
                <figcaption className="wg-muted mt-3 text-sm"><strong>{it.author}</strong>{it.role && ` · ${it.role}`}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className={`grid grid-cols-1 gap-6 ${v === "c" ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {items.map((it, i) => (
              <figure key={i} className={`p-6 text-left ${v === "a" ? "wg-card" : "wg-soft-bg rounded-2xl"}`}>
                <blockquote>“{it.quote}”</blockquote>
                <figcaption className="mt-4 text-sm"><strong>{it.author}</strong>{it.role && <span className="wg-muted"> · {it.role}</span>}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </Wrap>
    </SectionShell>
  );
}
