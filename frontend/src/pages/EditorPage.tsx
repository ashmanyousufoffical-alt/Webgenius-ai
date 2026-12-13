import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { AddSectionButton } from "@/components/editor/AddSectionDialog";
import { DEVICES, EditorToolbar, type DeviceId } from "@/components/editor/EditorToolbar";
import { LinkTargetList, LinkTargetsProvider } from "@/components/editor/fields";
import { PropertiesPanel } from "@/components/editor/PropertiesPanel";
import { SectionList } from "@/components/editor/SectionList";
import { PreviewFrame } from "@/components/site/PreviewFrame";
import { Alert } from "@/components/ui/Alert";
import { api, ApiError, type Project } from "@/lib/api";
import { SECTION_LABEL } from "@/lib/sectionFactory";
import { sectionsOf, themeOf } from "@/lib/siteSpec";
import { isHex, problemsIn } from "@/lib/validate";
import { selectDirty, useEditor } from "@/store/editorStore";

type Panel = "sections" | "preview" | "edit";
const PANELS: [Panel, string][] = [["sections", "Sections"], ["preview", "Page"], ["edit", "Edit"]];

export default function EditorPage() {
  const projectId = Number(useParams().id);
  const [search, setSearch] = useSearchParams();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [panel, setPanel] = useState<Panel>("preview");
  const [ready, setReady] = useState(false);

  const { sections, theme, selectedId, select, save, saveError, pageId, undo, redo } = useEditor();
  const dirty = useEditor(selectDirty);

  const slugParam = search.get("page");

  // Load the project and the chosen page into the editor.
  useEffect(() => {
    let off = false;
    setReady(false); setError(null);
    useEditor.getState().reset();
    if (!Number.isInteger(projectId)) { setError({ message: "Project not found", notFound: true }); return; }
    (async () => {
      try {
        const p = await api.projects.get(projectId);
        const ordered = [...p.pages].sort((a, b) => a.position - b.position);
        const target = ordered.find((x) => x.slug === slugParam) ?? ordered[0];
        if (!target) throw new ApiError("This project has no pages", 404);
        const page = await api.pages.get(target.id);
        if (off) return;
        setProject({ ...p, pages: ordered });
        useEditor.getState().load({ projectId: p.id, pageId: page.id, sections: sectionsOf(page.content), theme: themeOf(p.theme) });
        setReady(true);
      } catch (e) {
        if (!off) setError({ message: e instanceof Error ? e.message : "Could not load the editor", notFound: e instanceof ApiError && e.status === 404 });
      }
    })();
    return () => { off = true; };
  }, [projectId, slugParam]);

  const problems = useMemo(() => problemsIn(sections), [sections]);
  const problemCounts = useMemo(() => {
    const m: Record<string, number> = {};
    problems.forEach((p) => { m[p.sectionId] = (m[p.sectionId] ?? 0) + 1; });
    return m;
  }, [problems]);
  const themeBad = ![theme.primary, theme.background, theme.text].every(isHex);
  const blockedReason = themeBad
    ? "Fix the site colors first"
    : problems.length > 0 ? `Fix ${problems.length} problem${problems.length > 1 ? "s" : ""} first (marked "needs attention")` : null;

  const confirmLeave = useCallback(
    () => !selectDirty(useEditor.getState()) || window.confirm("You have unsaved changes. Leave without saving?"),
    [],
  );

  // Warn before closing the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const doSave = useCallback(() => { if (!blockedReason) void save(); }, [blockedReason, save]);

  // Keyboard shortcuts. Undo/redo are left to the browser while typing in a field.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, select") !== null;
      if (k === "s") { e.preventDefault(); doSave(); }
      else if (!typing && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (!typing && k === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [doSave, undo, redo]);

  // On small screens, choosing a section brings up its settings.
  useEffect(() => {
    if (selectedId && window.matchMedia("(max-width: 1023px)").matches) setPanel("edit");
  }, [selectedId]);

  const changePage = (slug: string) => {
    if (slug === (slugParam ?? project?.pages[0]?.slug)) return;
    if (!confirmLeave()) return;
    setSearch({ page: slug });
  };

  const targets = useMemo(() => ({
    sections: sections.map((s) => ({ id: s.id, label: SECTION_LABEL[s.type] })),
    pages: (project?.pages ?? []).map((p) => ({ slug: p.slug, title: p.title })),
  }), [sections, project]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <h1 className="mb-3 text-xl font-bold">{error.notFound ? "Project not found" : "Something went wrong"}</h1>
        <Alert>{error.message}</Alert>
        <p className="mt-4"><Link to="/dashboard" className="text-brand-600 underline">Back to dashboard</Link></p>
      </div>
    );
  }
  if (!ready || !project) return <p role="status" className="p-6 text-slate-500">Loading editor…</p>;

  const selected = sections.find((s) => s.id === selectedId) ?? null;
  const currentSlug = project.pages.find((p) => p.id === pageId)?.slug ?? project.pages[0].slug;
  const width = DEVICES.find((d) => d.id === device)!.width;
  const show = (p: Panel) => (panel === p ? "flex" : "hidden") + " lg:flex";

  return (
    <LinkTargetsProvider value={targets}>
      <LinkTargetList />
      <div className="flex h-screen flex-col bg-slate-100">
        <EditorToolbar projectId={project.id} projectName={project.name} pages={project.pages} currentSlug={currentSlug}
          onPageChange={changePage} device={device} onDevice={setDevice} onSave={doSave} blockedReason={blockedReason} confirmLeave={confirmLeave} />

        {saveError && <div className="px-3 pt-2"><Alert>{saveError}</Alert></div>}

        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_340px]">
          <aside aria-label="Sections" className={`${show("sections")} min-h-0 flex-col border-r border-slate-200 bg-slate-50`}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3">
              <h2 className="text-sm font-bold text-slate-900">Sections</h2>
              <AddSectionButton />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <SectionList sections={sections} problemCounts={problemCounts} />
              {selectedId && <button type="button" onClick={() => select(null)} className="mt-3 text-xs font-medium text-slate-600 underline">Site colors and fonts</button>}
            </div>
          </aside>

          <main className={`${show("preview")} min-h-0 min-w-0 justify-center overflow-auto`}>
            {sections.length === 0 ? (
              <div className="m-auto max-w-sm p-6 text-center">
                <h2 className="text-lg font-bold text-slate-900">This page is empty</h2>
                <p className="mt-1 text-sm text-slate-600">Add your first section to start building.</p>
                <div className="mt-4"><AddSectionButton /></div>
              </div>
            ) : (
              <PreviewFrame
                sections={sections} theme={theme} editing selectedId={selectedId} onSelect={select}
                pages={project.pages} currentSlug={currentSlug} title={`Editing ${project.name} (${device})`}
                className="h-full max-w-full bg-white shadow-lg lg:my-3" style={{ width: width ?? "100%" }}
              />
            )}
          </main>

          <aside aria-label="Properties" className={`${show("edit")} min-h-0 flex-col border-l border-slate-200 bg-white`}>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <PropertiesPanel section={selected} problems={problems.filter((p) => p.sectionId === selectedId).map((p) => p.message)} key={selected?.id ?? "site"} />
            </div>
          </aside>
        </div>

        <nav aria-label="Editor panels" className="grid grid-cols-3 border-t border-slate-200 bg-white lg:hidden">
          {PANELS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}
              className={`py-3 text-sm font-semibold ${panel === id ? "text-brand-700" : "text-slate-500"}`}>{label}</button>
          ))}
        </nav>
      </div>
    </LinkTargetsProvider>
  );
}
