import { useEffect, useRef, useState, type ReactNode } from "react";

import { ScaledSite } from "@/components/site/ScaledSite";
import { api, type Project } from "@/lib/api";
import { sectionsOf, themeOf, type Section } from "@/lib/siteSpec";

/** Live thumbnail of the project's first page. Loads only once scrolled into view; falls back to `fallback`. */
export function ProjectThumbnail({ project, fallback }: { project: Project; fallback: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [sections, setSections] = useState<Section[] | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return setVisible(true);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect(); }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const firstId = [...project.pages].sort((a, b) => a.position - b.position)[0]?.id;
  useEffect(() => {
    if (!visible || firstId === undefined) return;
    let cancelled = false;
    api.pages.get(firstId)
      .then((p) => !cancelled && setSections(sectionsOf(p.content)))
      .catch(() => !cancelled && setSections([]));
    return () => { cancelled = true; };
  }, [visible, firstId, project.updated_at]);

  return (
    <div ref={ref} className="h-full w-full">
      {sections && sections.length > 0
        ? <ScaledSite sections={sections} theme={themeOf(project.theme)} className="h-full w-full" />
        : fallback}
    </div>
  );
}
