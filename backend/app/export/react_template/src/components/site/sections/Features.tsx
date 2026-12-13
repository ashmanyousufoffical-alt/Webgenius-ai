import type { FeaturesSection } from "@/lib/siteSpec";

import { ICONS, SectionHeader, SectionShell, Wrap } from "../ui";

export function Features({ section }: { section: FeaturesSection }) {
  const { heading, subheading, items } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} sub={subheading} center={center} />
        {v === "b" ? (
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {items.map((it, i) => {
              const Icon = ICONS[it.icon] ?? ICONS.sparkles;
              return (
                <li key={i} className="flex gap-4 text-left">
                  <span className="wg-primary-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"><Icon className="h-5 w-5" /></span>
                  <div><h3 className="text-lg font-semibold">{it.title}</h3><p className="wg-muted mt-1">{it.text}</p></div>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${v === "c" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {items.map((it, i) => {
              const Icon = ICONS[it.icon] ?? ICONS.sparkles;
              return (
                <li key={i} className={`${v === "a" ? "wg-card p-6" : "wg-soft-bg rounded-2xl p-5"} text-left`}>
                  <span className="wg-primary-bg mb-4 flex h-11 w-11 items-center justify-center rounded-xl"><Icon className="h-5 w-5" /></span>
                  <h3 className="text-lg font-semibold">{it.title}</h3>
                  <p className="wg-muted mt-2">{it.text}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Wrap>
    </SectionShell>
  );
}
