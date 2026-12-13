import type { HeroSection } from "@/lib/siteSpec";

import { Img, LinkButton, SectionShell, Wrap } from "../ui";

export function Hero({ section }: { section: HeroSection }) {
  const { heading, subheading, cta_primary, cta_secondary, image_url } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  const buttons = (onDark: boolean) => (
    <div className={`mt-8 flex flex-wrap gap-3 ${center || v === "b" ? "justify-center" : ""}`}>
      {cta_primary && <LinkButton link={cta_primary} kind={onDark ? "light" : "primary"} />}
      {cta_secondary && <LinkButton link={cta_secondary} kind={onDark ? "ghost-light" : "outline"} />}
    </div>
  );

  if (v === "b") {
    return (
      <SectionShell id={section.id} style={section.style}>
        <Wrap>
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight md:text-6xl">{heading}</h1>
            <p className="wg-muted mt-5 text-lg md:text-xl">{subheading}</p>
            {buttons(false)}
          </div>
          {image_url && (
            <div className="mt-12 aspect-[16/7] overflow-hidden rounded-2xl"><Img url={image_url} /></div>
          )}
        </Wrap>
      </SectionShell>
    );
  }

  if (v === "c") {
    return (
      <section id={section.id} className="wg-primary-bg relative overflow-hidden">
        {image_url && <div className="absolute inset-0 opacity-25"><Img url={image_url} /></div>}
        <Wrap className="relative py-20 text-center md:py-32">
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">{heading}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg opacity-90 md:text-xl">{subheading}</p>
          {buttons(true)}
        </Wrap>
      </section>
    );
  }

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold tracking-tight md:text-6xl">{heading}</h1>
          <p className="wg-muted mt-5 text-lg md:text-xl">{subheading}</p>
          {buttons(false)}
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-2xl"><Img url={image_url} /></div>
      </Wrap>
    </SectionShell>
  );
}
