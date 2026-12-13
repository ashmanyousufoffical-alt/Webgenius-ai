import { Check } from "lucide-react";

import type { PricingSection } from "@/lib/siteSpec";

import { SiteLink } from "../SiteContext";
import { SectionHeader, SectionShell, Wrap } from "../ui";

export function Pricing({ section }: { section: PricingSection }) {
  const { heading, subheading, plans } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} sub={subheading} center={center} />
        <div className={`grid grid-cols-1 gap-6 items-stretch ${v === "c" ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
          {plans.map((p, i) => (
            <div
              key={i}
              className={`flex flex-col p-6 text-left ${v === "b" ? "rounded-2xl border-2 wg-divider" : "wg-card"} ${p.highlighted ? "!border-2 wg-primary-border shadow-lg" : ""}`}
            >
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-3 text-3xl font-bold">
                {p.price}
                {p.period && <span className="wg-muted text-base font-normal"> / {p.period}</span>}
              </p>
              <ul className="my-6 flex-1 space-y-2">
                {p.features.map((f, j) => (
                  <li key={j} className="flex gap-2"><Check className="wg-primary-text mt-1 h-4 w-4 shrink-0" /><span>{f}</span></li>
                ))}
              </ul>
              <SiteLink href={p.cta_href || "#"} className={`wg-btn ${p.highlighted ? "wg-btn-primary" : "wg-btn-outline"}`}>
                {p.cta_label}
              </SiteLink>
            </div>
          ))}
        </div>
      </Wrap>
    </SectionShell>
  );
}
