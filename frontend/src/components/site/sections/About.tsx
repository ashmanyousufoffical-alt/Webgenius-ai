import type { AboutSection } from "@/lib/siteSpec";

import { Img, SectionShell, Wrap } from "../ui";

export function About({ section }: { section: AboutSection }) {
  const { heading, body, image_url } = section.content;
  const v = section.variant;
  const paragraphs = body.split(/\n{2,}/).filter(Boolean);
  const text = (
    <div>
      <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{heading}</h2>
      <div className="wg-muted mt-4 space-y-4 text-lg">
        {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </div>
  );

  if (v === "c") {
    return (
      <SectionShell id={section.id} style={section.style}>
        <Wrap>
          <div className="wg-soft-bg mx-auto max-w-3xl rounded-3xl p-8 md:p-12">{text}</div>
        </Wrap>
      </SectionShell>
    );
  }
  const img = <div className="aspect-[4/3] overflow-hidden rounded-2xl"><Img url={image_url} /></div>;
  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
        {v === "b" ? <>{text}{img}</> : <>{img}{text}</>}
      </Wrap>
    </SectionShell>
  );
}
