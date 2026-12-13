import { ArrowLeft, Check, Download, Eye, Monitor, Redo2, Save, Smartphone, Tablet, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { ExportDialog } from "@/components/export/ExportDialog";

import { Button } from "@/components/ui/Button";
import type { PageSummary } from "@/lib/api";
import { selectDirty, useEditor } from "@/store/editorStore";

export const DEVICES = [
  { id: "desktop", label: "Desktop", width: null, Icon: Monitor },
  { id: "tablet", label: "Tablet", width: 768, Icon: Tablet },
  { id: "mobile", label: "Mobile", width: 375, Icon: Smartphone },
] as const;
export type DeviceId = (typeof DEVICES)[number]["id"];

interface Props {
  projectId: number;
  projectName: string;
  pages: PageSummary[];
  currentSlug: string;
  onPageChange: (slug: string) => void;
  device: DeviceId;
  onDevice: (d: DeviceId) => void;
  onSave: () => void;
  blockedReason: string | null;
  confirmLeave: () => boolean;
}

export function EditorToolbar({
  projectId, projectName, pages, currentSlug, onPageChange, device, onDevice, onSave, blockedReason, confirmLeave,
}: Props) {
  const { undo, redo, past, future, saving, saveError, justSaved } = useEditor();
  const dirty = useEditor(selectDirty);
  const [exportOpen, setExportOpen] = useState(false);

  const status = saving ? "Saving…" : saveError ? "Not saved" : dirty ? "Unsaved changes" : justSaved ? "All changes saved" : "Saved";
  const statusCls = saveError ? "text-red-600" : dirty ? "text-amber-700" : "text-green-700";

  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-3 py-2">
      <Link to={`/projects/${projectId}`} onClick={(e) => { if (!confirmLeave()) e.preventDefault(); }}
        className="inline-flex items-center gap-1.5 rounded-md px-1 text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <ArrowLeft aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">Back</span>
      </Link>
      <h1 className="min-w-0 max-w-[40vw] truncate text-sm font-bold text-slate-900 sm:max-w-xs">{projectName}</h1>

      {pages.length > 1 && (
        <>
          <label htmlFor="editor-page" className="sr-only">Page</label>
          <select id="editor-page" value={currentSlug} onChange={(e) => onPageChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
            {pages.map((p) => <option key={p.id} value={p.slug}>{p.title}</option>)}
          </select>
        </>
      )}

      <div className="flex">
        <button type="button" onClick={undo} disabled={past.length === 0} aria-label="Undo" title="Undo (Ctrl+Z)"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-30"><Undo2 className="h-4 w-4" /></button>
        <button type="button" onClick={redo} disabled={future.length === 0} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-30"><Redo2 className="h-4 w-4" /></button>
      </div>

      <div role="group" aria-label="Preview size" className="ml-auto flex rounded-lg border border-slate-200 p-0.5">
        {DEVICES.map(({ id, label, width, Icon }) => (
          <button key={id} type="button" aria-pressed={device === id} onClick={() => onDevice(id)} title={width ? `${label} (${width}px)` : label}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${device === id ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            <Icon aria-hidden className="h-4 w-4" /><span className="hidden xl:inline">{label}</span><span className="sr-only xl:hidden">{label}</span>
          </button>
        ))}
      </div>

      <Link to={`/projects/${projectId}/preview${currentSlug ? `?page=${currentSlug}` : ""}`}
        onClick={(e) => { if (!confirmLeave()) e.preventDefault(); }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <Eye aria-hidden className="h-4 w-4" /> <span className="hidden md:inline">Preview</span><span className="sr-only md:hidden">Preview</span>
      </Link>

      <button type="button" onClick={() => setExportOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <Download aria-hidden className="h-4 w-4" /> <span className="hidden md:inline">Export</span><span className="sr-only md:hidden">Export</span>
      </button>
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} projectId={projectId} projectName={projectName} unsaved={dirty} />

      <span role="status" aria-live="polite" className={`hidden text-xs font-medium sm:inline ${statusCls}`}>
        {!dirty && !saving && !saveError && <Check aria-hidden className="mr-1 inline h-3.5 w-3.5" />}{status}
      </span>
      <Button onClick={onSave} disabled={saving || !dirty || !!blockedReason} title={blockedReason ?? "Save (Ctrl+S)"}>
        <Save aria-hidden className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
      </Button>
    </header>
  );
}
