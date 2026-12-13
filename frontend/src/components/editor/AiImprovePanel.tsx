import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { api, type AIStatus, type ImproveSectionResult, type ProviderName } from "@/lib/api";
import { changedLeaves } from "@/lib/diff";
import { SECTION_LABEL } from "@/lib/sectionFactory";
import type { Section } from "@/lib/siteSpec";
import { selectDirty, useEditor } from "@/store/editorStore";

const PRESETS = ["Make it shorter", "Make it more professional", "Make it friendlier", "Fix spelling and grammar"];

export function AiImprovePanel({ section }: { section: Section }) {
  const { pageId, save, replace } = useEditor();
  const dirty = useEditor(selectDirty);
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [provider, setProvider] = useState<ProviderName>("mock");
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImproveSectionResult | null>(null);

  useEffect(() => {
    let off = false;
    api.ai.status().then((s) => { if (!off) { setStatus(s); setProvider(s.default_provider); } }).catch(() => {});
    return () => { off = true; };
  }, []);
  // A suggestion belongs to one section.
  useEffect(() => { setResult(null); setError(null); }, [section.id]);

  const selected = status?.providers.find((p) => p.name === provider);
  const unavailable = selected && selected.state !== "ready";

  const run = async (text: string) => {
    if (!text.trim() || pageId === null) return;
    setBusy(true); setError(null); setResult(null);
    try {
      // The server improves the *saved* copy of the section, so save first.
      if (dirty && !(await save())) throw new Error("Fix the problems shown above, save, then try again.");
      setResult(await api.ai.improveSection({ page_id: pageId, section_id: section.id, instruction: text.trim(), provider }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const changes = result ? changedLeaves((section as { content: unknown }).content, (result.section as { content?: unknown }).content) : [];
  const label = result ? (result.is_real_ai ? "AI suggestion" : "Sample generator suggestion (not AI)") : "";

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Ask for a better version of this {SECTION_LABEL[section.type].toLowerCase()} section. Nothing changes until you press <strong>Use this</strong>.
      </p>

      {status && (
        <div>
          <label htmlFor="ai-provider" className="mb-1 block text-xs font-semibold text-slate-700">Writer</label>
          <select id="ai-provider" value={provider} onChange={(e) => setProvider(e.target.value as ProviderName)}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            {status.providers.map((p) => (
              <option key={p.name} value={p.name}>{p.label}{p.is_real_ai ? "" : " (not AI)"}{p.state === "ready" ? "" : " – unavailable"}</option>
            ))}
          </select>
          {unavailable && <p className="mt-1 text-xs text-red-600">{selected?.message}</p>}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p} type="button" disabled={busy || !!unavailable} onClick={() => run(p)}
            className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">{p}</button>
        ))}
      </div>

      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void run(instruction); }}>
        <label htmlFor="ai-instruction" className="block text-xs font-semibold text-slate-700">Or describe the change</label>
        <textarea id="ai-instruction" rows={2} maxLength={500} value={instruction} onChange={(e) => setInstruction(e.target.value)}
          placeholder="e.g. mention that we deliver in Lahore"
          className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
        <Button type="submit" disabled={busy || !instruction.trim() || !!unavailable}>
          <Sparkles aria-hidden className="h-4 w-4" /> {busy ? "Working…" : "Improve"}
        </Button>
      </form>

      {error && <Alert>{error}</Alert>}

      {result && (
        <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-3">
          <p className="text-xs font-semibold text-brand-700">{label}</p>
          {changes.length === 0 ? (
            <p className="text-sm text-slate-700">No changes suggested for this section.</p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto text-xs">
              {changes.map((c, i) => (
                <li key={i} className="rounded-lg bg-white p-2">
                  <p className="font-semibold capitalize text-slate-600">{c.path}</p>
                  <p className="text-slate-500 line-through">{c.before}</p>
                  <p className="text-slate-900">{c.after}</p>
                </li>
              ))}
            </ul>
          )}
          {result.warnings.map((w, i) => <p key={i} className="text-xs text-amber-800">{w}</p>)}
          <div className="flex gap-2">
            {changes.length > 0 && <Button onClick={() => { replace(section.id, result.section as unknown as Section); setResult(null); }}>Use this</Button>}
            <Button variant="secondary" onClick={() => setResult(null)}>{changes.length > 0 ? "Discard" : "Close"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
