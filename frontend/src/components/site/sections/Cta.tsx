import type { CtaSection } from "@/lib/siteSpec";

import { LinkButton, SectionShell, Wrap } from "../ui";

export function Cta({ section }: { section: CtaSection }) {
  const { heading, text, button } = section.content;
  const v = section.variant;

  if (v === "b") {
    return (
      <SectionShell id={section.id} style={section.style}>
        <Wrap>
          <div className="wg-soft-bg flex flex-col items-center justify-between gap-6 rounded-3xl p-8 text-center md:flex-row md:p-12 md:text-left">
            <div><h2 className="text-2xl font-bold md:text-3xl">{heading}</h2><p className="wg-muted mt-2">{text}</p></div>
            <div className="shrink-0"><LinkButton link={button} /></div>
          </div>
        </Wrap>
      </SectionShell>
    );
  }
  if (v === "c") {
    return (
      <SectionShell id={section.id} style={section.style}>
        <Wrap>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold md:text-4xl">{heading}</h2>
            <p className="wg-muted mt-3 text-lg">{text}</p>
            <div className="mt-6"><LinkButton link={button} /></div>
          </div>
        </Wrap>
      </SectionShell>
    );
  }
  return (
    <section id={section.id} className="wg-primary-bg py-14 text-center md:py-20">
      <Wrap>
        <h2 className="mx-auto max-w-2xl text-3xl font-bold md:text-4xl">{heading}</h2>
        <p className="mx-auto mt-3 max-w-xl text-lg opacity-90">{text}</p>
        <div className="mt-6"><LinkButton link={button} kind="light" /></div>
      </Wrap>
    </section>
  );
}
