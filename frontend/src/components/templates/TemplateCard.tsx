import { Link } from "react-router-dom";

import { ScaledSite } from "@/components/site/ScaledSite";
import type { SiteTemplate } from "@/lib/api";
import { sectionsOf, themeOf } from "@/lib/siteSpec";

export function TemplateCard({ template, to }: { template: SiteTemplate; to: string }) {
  const home = template.pages[0];
  return (
    <li className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link to={to} aria-label={`Preview ${template.name}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500">
        <div className="h-48 overflow-hidden border-b border-slate-100 bg-slate-100">
          <ScaledSite sections={sectionsOf({ sections: home.sections })} theme={themeOf(template.theme)} className="h-full w-full" />
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900">{template.name}</h3>
          <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">{template.category}</span>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">{template.description}</p>
        <p className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{template.pages.length} {template.pages.length === 1 ? "page" : "pages"}</span>
          <Link to={to} className="font-semibold text-brand-700 hover:underline">Preview and use →</Link>
        </p>
      </div>
    </li>
  );
}
