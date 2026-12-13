import { Menu, X } from "lucide-react";
import { useState } from "react";

import type { NavbarSection } from "@/lib/siteSpec";

import { SiteLink } from "../SiteContext";
import { LinkButton, SectionShell, Wrap } from "../ui";

export function Navbar({ section }: { section: NavbarSection }) {
  const { brand, links, cta } = section.content;
  const [open, setOpen] = useState(false);
  const v = section.variant;
  const center = v === "b";
  const filled = v === "c";

  return (
    <SectionShell id={section.id} style={section.style} as="header" noPadding>
      <div className={filled ? "wg-primary-bg" : "border-b wg-divider"}>
        <Wrap className="relative flex items-center justify-between gap-4 py-4">
          <span className="min-w-0 text-xl font-bold tracking-tight">{brand}</span>
          <nav aria-label="Main" className={`hidden shrink-0 md:flex items-center gap-6 ${center ? "absolute left-1/2 -translate-x-1/2" : ""}`}>
            {links.map((l, i) => (
              <SiteLink key={i} href={l.href} className="whitespace-nowrap text-sm font-medium hover:underline">{l.label}</SiteLink>
            ))}
          </nav>
          <div className="hidden shrink-0 whitespace-nowrap md:block">
            {cta && <LinkButton link={cta} kind={filled ? "light" : "primary"} />}
          </div>
          <button
            type="button"
            className="shrink-0 rounded-lg p-2 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </Wrap>
        {open && (
          <Wrap className="flex flex-col gap-3 pb-4 md:hidden">
            {links.map((l, i) => (
              <SiteLink key={i} href={l.href} className="py-1 font-medium" onClick={() => setOpen(false)}>{l.label}</SiteLink>
            ))}
            {cta && <LinkButton link={cta} kind={filled ? "light" : "primary"} />}
          </Wrap>
        )}
      </div>
    </SectionShell>
  );
}
