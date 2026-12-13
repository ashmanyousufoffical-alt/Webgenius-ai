import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { TemplateCard } from "@/components/templates/TemplateCard";
import { Alert } from "@/components/ui/Alert";
import { Container } from "@/components/ui/Container";
import { api, type SiteTemplate } from "@/lib/api";

export default function TemplatesPage() {
  const [params] = useSearchParams();
  const projectId = params.get("project");
  const [templates, setTemplates] = useState<SiteTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let off = false;
    api.templates.list().then((t) => !off && setTemplates(t)).catch((e) => !off && setError(e instanceof Error ? e.message : "Could not load templates"));
    return () => { off = true; };
  }, []);

  const categories = useMemo(() => ["All", ...new Set((templates ?? []).map((t) => t.category))], [templates]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (templates ?? []).filter(
      (t) => (category === "All" || t.category === category) &&
        (!q || [t.name, t.description, t.category, ...t.tags].some((x) => x.toLowerCase().includes(q))),
    );
  }, [templates, category, query]);

  return (
    <>
      <Navbar />
      <main>
        <Container className="py-12">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Template library</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Pick a starting point, then make it yours in the editor. Every template uses sample wording and empty contact details, so nothing
            pretends to be your real business.
          </p>
          {projectId && (
            <p className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
              Choosing a template for one of your existing projects. <Link to={`/projects/${projectId}`} className="font-semibold underline">Cancel</Link>
            </p>
          )}

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${category === c ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
                  {c}
                </button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <label htmlFor="template-search" className="sr-only">Search templates</label>
              <input id="template-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates"
                className="block w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
            </div>
          </div>

          <div className="mt-8">
            {error ? <Alert>{error}</Alert>
              : !templates ? <p role="status" className="text-slate-500">Loading templates…</p>
              : shown.length === 0 ? (
                <p role="status" className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-600">
                  No templates match. <button type="button" className="font-semibold text-brand-700 underline" onClick={() => { setCategory("All"); setQuery(""); }}>Clear filters</button>
                </p>
              ) : (
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((t) => <TemplateCard key={t.id} template={t} to={`/templates/${t.id}${projectId ? `?project=${projectId}` : ""}`} />)}
                </ul>
              )}
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
