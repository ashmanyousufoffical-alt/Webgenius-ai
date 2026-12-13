import type { ProductGallerySection } from "@/lib/siteSpec";

import { Img, SectionHeader, SectionShell, Wrap } from "../ui";

export function ProductGallery({ section }: { section: ProductGallerySection }) {
  const { heading, subheading, items } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";
  const cols = v === "c" ? "sm:grid-cols-2" : v === "b" ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} sub={subheading} center={center} />
        <ul className={`grid grid-cols-1 gap-6 ${cols}`}>
          {items.map((it, i) => (
            <li key={i} className={`overflow-hidden text-left ${v === "b" ? "" : "wg-card"}`}>
              <div className={`${v === "c" ? "aspect-[16/10]" : "aspect-square"} overflow-hidden ${v === "b" ? "rounded-2xl" : ""}`}>
                <Img url={it.image_url} alt={it.name} />
              </div>
              <div className={v === "b" ? "pt-3" : "p-5"}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">{it.name}</h3>
                  {it.price && <span className="wg-primary-text shrink-0 font-semibold">{it.price}</span>}
                </div>
                {it.description && <p className="wg-muted mt-1 text-sm">{it.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Wrap>
    </SectionShell>
  );
}
