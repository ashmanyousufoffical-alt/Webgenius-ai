import { useEffect, useRef, useState } from "react";

import type { Section, Theme } from "@/lib/siteSpec";

import { PreviewFrame } from "./PreviewFrame";

const DESKTOP_WIDTH = 1280;

/** A small, non-interactive picture of a site: a desktop-width frame scaled to fit its box. */
export function ScaledSite({ sections, theme, className = "" }: { sections: Section[]; theme: Theme; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = size.w / DESKTOP_WIDTH;
  return (
    <div ref={box} className={`relative overflow-hidden ${className}`} aria-hidden>
      {size.w > 0 && (
        <PreviewFrame
          sections={sections}
          theme={theme}
          title="Site thumbnail"
          style={{
            position: "absolute", top: 0, left: 0, width: DESKTOP_WIDTH, height: size.h / scale,
            transform: `scale(${scale})`, transformOrigin: "top left", pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
