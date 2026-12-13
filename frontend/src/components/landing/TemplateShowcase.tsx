import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { ScaledSite } from "@/components/site/ScaledSite";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { api, type SiteTemplate } from "@/lib/api";
import { sectionsOf, themeOf } from "@/lib/siteSpec";

/** A few real templates from the library (the same data as /templates). */
export function TemplateShowcase() {
  const [templates, setTemplates] = useState<SiteTemplate[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let off = false;
    api.templates.list().then((t) => !off && setTemplates(t.slice(0, 7))).catch(() => !off && setFailed(true));
    return () => { off = true; };
  }, []);

  return (
    <section id="templates" className="scroll-mt-16 py-20">
      <Container>
        <SectionHeading
          eyebrow="Templates"
          title="Start from a proven layout"
          subtitle="Pick a starter, then make it your own in the editor."
        />
        {failed ? (
          <p className="mt-10 text-center text-slate-600">
            Templates could not be loaded right now. <Link to="/templates" className="font-semibold text-brand-700 underline">Try the template library</Link>.
          </p>
        ) : (
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(templates ?? []).map((t) => (
              <li key={t.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <Link to={`/templates/${t.id}`} aria-label={`Preview ${t.name}`} className="block">
                  <div className="h-32 overflow-hidden bg-slate-100">
                    <ScaledSite sections={sectionsOf({ sections: t.pages[0].sections })} theme={themeOf(t.theme)} className="h-full w-full" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-slate-900">{t.name}</h3>
                    <p className="text-sm text-slate-600">{t.category}</p>
                  </div>
                </Link>
              </li>
            ))}
            <li className="flex items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6">
              <Button to="/templates" variant="secondary">
                Browse all templates
              </Button>
            </li>
          </ul>
        )}
      </Container>
    </section>
  );
}
