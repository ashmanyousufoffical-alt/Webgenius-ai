import type { FooterSection } from "@/lib/siteSpec";

import { SiteLink } from "../SiteContext";
import { SectionShell, Wrap } from "../ui";

export function Footer({ section }: { section: FooterSection }) {
  const { brand, text, links } = section.content;
  const v = section.variant;
  const linkEls = links.map((l, i) => (
    <SiteLink key={i} href={l.href} className="text-sm hover:underline">{l.label}</SiteLink>
  ));

  return (
    <SectionShell id={section.id} style={section.style} as="footer" noPadding>
      <div className={v === "c" ? "wg-primary-bg" : "border-t wg-divider"}>
        <Wrap className="py-10">
          {v === "b" ? (
            <div className="text-center">
              <p className="text-lg font-bold">{brand}</p>
              <nav aria-label="Footer" className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">{linkEls}</nav>
              <p className="mt-6 text-sm opacity-75">{text}</p>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-6 md:flex-row">
              <div className="max-w-sm"><p className="text-lg font-bold">{brand}</p><p className="mt-2 text-sm opacity-75">{text}</p></div>
              <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 md:justify-end">{linkEls}</nav>
            </div>
          )}
        </Wrap>
      </div>
    </SectionShell>
  );
}
