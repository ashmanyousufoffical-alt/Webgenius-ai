import type { ServicesSection } from "@/lib/siteSpec";

import { SectionHeader, SectionShell, Wrap } from "../ui";

export function Services({ section }: { section: ServicesSection }) {
  const { heading, subheading, items } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} sub={subheading} center={center} />
        {v === "b" ? (
          <ul className="divide-y wg-divider border-y wg-divider text-left">
            {items.map((it, i) => (
              <li key={i} className="flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:justify-between md:gap-8">
                <div><h3 className="text-lg font-semibold">{it.title}</h3><p className="wg-muted mt-1">{it.text}</p></div>
                {it.price && <span className="wg-primary-text shrink-0 font-semibold">{it.price}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <ul className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${v === "c" ? "" : "lg:grid-cols-3"}`}>
            {items.map((it, i) => (
              <li key={i} className={`text-left p-6 ${v === "a" ? "wg-card" : "border-l-4 wg-primary-border wg-soft-bg rounded-r-2xl"}`}>
                <h3 className="text-lg font-semibold">{it.title}</h3>
                <p className="wg-muted mt-2">{it.text}</p>
                {it.price && <p className="wg-primary-text mt-3 font-semibold">{it.price}</p>}
              </li>
            ))}
          </ul>
        )}
      </Wrap>
    </SectionShell>
  );
}
