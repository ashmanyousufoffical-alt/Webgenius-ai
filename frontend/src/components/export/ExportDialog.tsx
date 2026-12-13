import { Download } from "lucide-react";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError, type ExportFormat, type ExportSummary } from "@/lib/api";

const FORMATS: { id: ExportFormat; title: string; text: string }[] = [
  { id: "html", title: "Website (HTML, CSS, JS)", text: "Ready to open or upload anywhere. No tools needed." },
  { id: "react", title: "React project", text: "A Vite + React + Tailwind project for developers. Needs Node.js to run." },
];

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  projectId: number;
  projectName: string;
  /** True in the editor when there are changes that are not saved yet (they are not exported). */
  unsaved?: boolean;
}

export function ExportDialog({ open, onClose, projectId, projectName, unsaved }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={`Export "${projectName}"`}>
      <Body projectId={projectId} onClose={onClose} unsaved={unsaved} />
    </Modal>
  );
}

function Body({ projectId, onClose, unsaved }: Pick<Props, "projectId" | "onClose" | "unsaved">) {
  const [format, setFormat] = useState<ExportFormat>("html");
  const [summary, setSummary] = useState<ExportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    if (!summary) return;
    setDownloading(true);
    setError(null);
    try {
      await api.exportDownload(projectId, format, summary.archive_name);
      window.setTimeout(onClose, 300);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not download the export.");
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setSummary(null);
    setError(null);
    api.exportSummary(projectId, format).then(
      (s) => !cancelled && setSummary(s),
      (e) => !cancelled && setError(e instanceof ApiError ? e.message : "Could not prepare the export."),
    );
    return () => {
      cancelled = true;
    };
  }, [projectId, format]);

  return (
    <div className="space-y-4">
      {unsaved && <Alert kind="info">You have unsaved changes. The export uses the last saved version, so save first if you want them included.</Alert>}

      <fieldset>
        <legend className="sr-only">Export type</legend>
        <div className="space-y-2">
          {FORMATS.map((f) => (
            <label key={f.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${format === f.id ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:bg-slate-50"}`}>
              <input type="radio" name="export-format" value={f.id} checked={format === f.id} onChange={() => setFormat(f.id)} className="mt-1" />
              <span><span className="block font-semibold text-slate-900">{f.title}</span><span className="text-slate-600">{f.text}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && <Alert>{error}</Alert>}
      {!error && !summary && <p role="status" className="text-sm text-slate-500">Preparing…</p>}

      {summary && (
        <div className="space-y-3 text-sm text-slate-700">
          <p>
            <strong>{summary.archive_name}</strong> · {summary.pages.length} {summary.pages.length === 1 ? "page" : "pages"} · {summary.files.length} files · {formatSize(summary.size_bytes)}
          </p>
          <details>
            <summary className="cursor-pointer font-medium text-slate-800">Files in the ZIP</summary>
            <ul className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-slate-50 p-3 font-mono text-xs">
              {summary.files.map((f) => <li key={f} className="break-all">{f}</li>)}
            </ul>
          </details>
          {summary.warnings.length > 0 && (
            <Alert kind="info">
              <p className="font-semibold">Things to check</p>
              <ul className="mt-1 list-disc pl-5">{summary.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </Alert>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500">This only creates a download on your computer. Nothing is published or uploaded.</p>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {summary ? (
          <Button onClick={download} disabled={downloading}>
            <Download aria-hidden className="h-4 w-4" /> {downloading ? "Preparing…" : "Download ZIP"}
          </Button>
        ) : (
          <Button disabled><Download aria-hidden className="h-4 w-4" /> Download ZIP</Button>
        )}
      </div>
    </div>
  );
}
