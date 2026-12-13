import { ArrowLeft, Monitor, Pencil, Smartphone, Tablet, Wand2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { PreviewFrame } from "@/components/site/PreviewFrame";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { api, ApiError, type Project } from "@/lib/api";
import { sectionsOf, themeOf, type SitePage } from "@/lib/siteSpec";

const DEVICES = [
  { id: "desktop", label: "Desktop", width: null, Icon: Monitor },
  { id: "tablet", label: "Tablet", width: 768, Icon: Tablet },
  { id: "mobile", label: "Mobile", width: 375, Icon: Smartphone },
] as const;

export default function PreviewPage() {
  const { id } = useParams();
  const projectId = Number(id);
  const [search, setSearch] = useSearchParams();
  const [project, setProject] = useState<Project | null>(null);
  const [pages, setPages] = useState<SitePage[]>([]);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");

  useEffect(() => {
    let cancelled = false;
    setProject(null);
    setPages([]);
    setError(null);
    if (!Number.isInteger(projectId)) {
      setError({ message: "Project not found", notFound: true });
      return;
    }
    (async () => {
      try {
        const p = await api.projects.get(projectId);
        const full = await Promise.all(p.pages.map((pg) => api.pages.get(pg.id)));
        if (cancelled) return;
        setProject(p);
        setPages(
          full
            .sort((a, b) => a.position - b.position)
            .map((pg) => ({ id: pg.id, title: pg.title, slug: pg.slug, sections: sectionsOf(pg.content) })),
        );
      } catch (e) {
        if (!cancelled)
          setError({
            message: e instanceof Error ? e.message : "Could not load the preview",
            notFound: e instanceof ApiError && e.status === 404,
          });
      }
    })();
    return () => { cancelled = true; };
  }, [projectId]);

  const slug = search.get("page");
  const current = useMemo(() => pages.find((p) => p.slug === slug) ?? pages[0], [pages, slug]);
  const theme = themeOf(project?.theme);
  const width = DEVICES.find((d) => d.id === device)!.width;
  const go = (s: string) => {
    if (pages.some((p) => p.slug === s)) setSearch({ page: s }, { replace: true });
  };

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <Link
          to={project ? `/projects/${project.id}` : "/dashboard"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Back
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">
          {project ? `Preview · ${project.name}` : "Preview"}
        </h1>
        <div role="group" aria-label="Preview size" className="flex rounded-lg border border-slate-200 p-0.5">
          {DEVICES.map(({ id: d, label, width: w, Icon }) => (
            <button
              key={d}
              type="button"
              aria-pressed={device === d}
              onClick={() => setDevice(d)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                device === d ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
              title={w ? `${label} (${w}px)` : label}
            >
              <Icon aria-hidden className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        {project && (
          <Button to={`/projects/${project.id}/edit${current ? `?page=${current.slug}` : ""}`} variant="secondary">
            <Pencil aria-hidden className="h-4 w-4" />
            <span className="hidden sm:inline">Edit</span>
            <span className="sr-only sm:hidden">Edit</span>
          </Button>
        )}
      </header>

      {pages.length > 1 && (
        <nav aria-label="Pages" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-1.5">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-current={current?.slug === p.slug ? "page" : undefined}
              onClick={() => go(p.slug)}
              className={`shrink-0 rounded-md px-3 py-1 text-sm font-medium ${
                current?.slug === p.slug ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {p.title}
            </button>
          ))}
        </nav>
      )}

      <main className="min-h-0 flex-1 overflow-auto">
        {error ? (
          <div className="mx-auto max-w-lg p-6">
            <h2 className="mb-3 text-xl font-bold">{error.notFound ? "Project not found" : "Something went wrong"}</h2>
            <Alert>{error.message}</Alert>
          </div>
        ) : !project ? (
          <p role="status" className="p-6 text-slate-500">Loading…</p>
        ) : !current || current.sections.length === 0 ? (
          <div className="mx-auto max-w-md p-8 text-center">
            <h2 className="text-xl font-bold text-slate-900">Nothing to preview yet</h2>
            <p className="mt-2 text-slate-600">This page has no sections. Generate a site and it will show up here.</p>
            <div className="mt-5">
              <Button to={`/projects/${project.id}/generate`}>
                <Wand2 aria-hidden className="h-4 w-4" />
                Generate with AI
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex h-full justify-center p-0 sm:p-4">
            <PreviewFrame
              key={`${current.id}`}
              sections={current.sections}
              theme={theme}
              pages={pages}
              currentSlug={current.slug}
              onNavigate={go}
              title={`${project.name} – ${current.title} (${device})`}
              className="h-full max-w-full bg-white shadow-lg"
              style={{ width: width ?? "100%" }}
            />
          </div>
        )}
      </main>
    </div>
  );
}
