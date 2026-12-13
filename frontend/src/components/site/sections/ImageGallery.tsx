import type { ImageGallerySection } from "@/lib/siteSpec";

import { Img, SectionHeader, SectionShell, Wrap } from "../ui";

export function ImageGallery({ section }: { section: ImageGallerySection }) {
  const { heading, images } = section.content;
  const v = section.variant;
  const center = section.style.align === "center";

  return (
    <SectionShell id={section.id} style={section.style}>
      <Wrap>
        <SectionHeader heading={heading} center={center} />
        <ul className={v === "c" ? "columns-2 gap-4 md:columns-3 [&>li]:mb-4" : `grid gap-4 ${v === "b" ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3"}`}>
          {images.map((im, i) => (
            <li key={i} className={`overflow-hidden rounded-xl ${v === "c" ? (i % 3 === 0 ? "aspect-[3/4]" : "aspect-square") : "aspect-square"}`}>
              <Img url={im.url} alt={im.alt} />
            </li>
          ))}
        </ul>
      </Wrap>
    </SectionShell>
  );
}
