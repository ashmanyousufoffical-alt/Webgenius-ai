import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";

import { DEVICES, type DeviceId } from "@/components/editor/EditorToolbar";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { UseTemplateDialog } from "@/components/templates/UseTemplateDialog";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { api, ApiError, type Project, type SiteTemplate } from "@/lib/api";
import { sectionsOf, themeOf } from "@/lib/siteSpec";
import { useAuthStore } from "@/store/authStore";

export default function TemplateDetailPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const [search, setSearch] = useSearchParams();
  const loggedIn = useAuthStore((s) => s.status === "authenticated");
  const [template, setTemplate] = useState<SiteTemplate | null>(null);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [using, setUsing] = useState(false);
  const [target, setTarget] = useState<Project | null>(null);

  const projectParam = Number(search.get("project"));
  const slug = search.get("page");

  useEffect(() => {
    let off = false;
    setTemplate(null); setError(null);
    api.templates.get(id)
      .then((t) => !off && setTemplate(t))
      .catch((e) => !off && setError({ message: e instanceof Error ? e.message : "Could not load the template", notFound: e instanceof ApiError && e.status === 404 }));
    return () => { off = true; };
  }, [id]);

  // "Use for one of my projects": only for a real project the user owns.
  useEffect(() => {
    setTarget(null);
    if (!loggedIn || !Number.isInteger(projectParam) || projectParam <= 0) return;
    let off = false;
    api.projects.get(projectParam).then((p) => !off && setTarget(p)).catch(() => {});
    return () => { off = true; };
  }, [loggedIn, projectParam]);

  const pages = useMemo(() => template?.pages.map((p) => ({ title: p.title, slug: p.slug })) ?? [], [template]);
  const current = template?.pages.find((p) => p.slug === slug) ?? template?.pages[0];
  const width = DEVICES.find((d) => d.id === device)!.width;
  const go = (s: string) => { if (pages.some((p) => p.slug === s)) setSearch((prev) => { const n = new URLSearchParams(prev); n.set("page", s); return n; }, { replace: true }); };

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <h1 className="mb-3 text-xl font-bold">{error.notFound ? "Template not found" : "Something went wrong"}</h1>
        <Alert>{error.message}</Alert>
        <p className="mt-4"><Link to="/templates" className="text-brand-600 underline">Back to all templates</Link></p>
      </div>
    );
  }
  if (!template || !current) return <p role="status" className="p-6 text-slate-500">Loading…</p>;

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <Link to={projectParam ? `/templates?project=${projectParam}` : "/templates"} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">All templates</span><span className="sr-only sm:hidden">All templates</span>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-slate-900">{template.name}</h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">{template.description}</p>
        </div>
        <div role="group" aria-label="Preview size" className="flex rounded-lg border border-slate-200 p-0.5">
          {DEVICES.map(({ id: d, label, width: w, Icon }) => (
            <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} title={w ? `${label} (${w}px)` : label}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${device === d ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon aria-hidden className="h-4 w-4" /><span className="hidden sm:inline">{label}</span><span className="sr-only sm:hidden">{label}</span>
            </button>
          ))}
        </div>
        {loggedIn ? (
          <Button onClick={() => setUsing(true)}>{target ? `Use for ${target.name}` : "Use this template"}</Button>
        ) : (
          <Link to="/login" state={{ from: { pathname: location.pathname } }}
            className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
            Log in to use this template
          </Link>
        )}
      </header>

      {pages.length > 1 && (
        <nav aria-label="Template pages" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-1.5">
          {template.pages.map((p) => (
            <button key={p.slug} type="button" aria-current={current.slug === p.slug ? "page" : undefined} onClick={() => go(p.slug)}
              className={`shrink-0 rounded-md px-3 py-1 text-sm font-medium ${current.slug === p.slug ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{p.title}</button>
          ))}
        </nav>
      )}

      <details className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
        <summary className="cursor-pointer font-medium">Sample content: what to replace ({template.notes.length})</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">{template.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      </details>

      <main className="flex min-h-0 flex-1 justify-center overflow-auto sm:p-4">
        <PreviewFrame key={current.slug} sections={sectionsOf({ sections: current.sections })} theme={themeOf(template.theme)}
          pages={pages} currentSlug={current.slug} onNavigate={go} title={`${template.name} – ${current.title} (${device})`}
          className="h-full max-w-full bg-white shadow-lg" style={{ width: width ?? "100%" }} />
      </main>

      {loggedIn && <UseTemplateDialog template={template} open={using} onClose={() => setUsing(false)} project={target} />}
    </div>
  );
}
