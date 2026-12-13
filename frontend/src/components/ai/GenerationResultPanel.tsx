import { FlaskConical, Sparkles, TriangleAlert } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { GenerationResult, PageContent } from "@/lib/api";
import { SECTION_LABELS } from "@/lib/generatorPresets";

function headingOf(section: { content: Record<string, unknown> }): string {
  const c = section.content;
  const value = c.heading ?? c.brand;
  return typeof value === "string" ? value : "";
}

export function GenerationResultPanel({
  result,
  pages,
  busy,
  onRegenerate,
}: {
  result: GenerationResult;
  pages: PageContent[] | null;
  busy: boolean;
  onRegenerate: () => void;
}) {
  const theme = result.project.theme;
  return (
    <section
      aria-labelledby="result-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      data-testid="generation-result"
    >
      <h2 id="result-heading" className="text-lg font-semibold text-slate-900">
        Your website is ready
      </h2>

      {result.is_real_ai ? (
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">
          <Sparkles aria-hidden className="h-4 w-4 shrink-0" />
          <span>
            Written by local AI: <strong>{result.model}</strong> via Ollama.
          </span>
        </p>
      ) : (
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <FlaskConical aria-hidden className="h-4 w-4 shrink-0" />
          <span>
            <strong>Sample content, not AI.</strong> This came from the built-in sample generator
            used for testing. Choose Ollama to have a real AI write your text.
          </span>
        </p>
      )}

      {theme && (
        <div className="mt-4 flex items-center gap-3 text-sm text-slate-600">
          <span>Colors</span>
          {(["primary", "background"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-5 w-5 rounded-full border border-slate-300"
                style={{ backgroundColor: theme[k] }}
              />
              <code className="text-xs">{theme[k]}</code>
            </span>
          ))}
        </div>
      )}

      <h3 className="mt-5 text-sm font-semibold text-slate-900">What was created</h3>
      {pages === null ? (
        <p className="mt-2 text-sm text-slate-500">Loading pages…</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {pages.map((p) => (
            <li key={p.id} className="rounded-xl border border-slate-200 p-3">
              <p className="text-sm font-semibold text-slate-900">
                {p.title} <span className="font-normal text-slate-500">/{p.slug}</span>
              </p>
              <ol className="mt-2 space-y-1 text-sm text-slate-600">
                {(p.content.sections ?? []).map((s) => (
                  <li key={s.id}>
                    <span className="font-medium text-slate-800">{SECTION_LABELS[s.type] ?? s.type}</span>
                    {headingOf(s) && <span className="text-slate-500">: {headingOf(s)}</span>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}

      {result.warnings.length > 0 && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <TriangleAlert aria-hidden className="h-4 w-4" />
            Before you publish
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <Alert kind="info">
          Your site is saved. Open the editor to change the text, colours and sections, or export it from the project page when you are happy with it.
        </Alert>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button to={`/projects/${result.project.id}/edit`}>Edit site</Button>
        <Button variant="secondary" to={`/projects/${result.project.id}/preview`}>Preview site</Button>
        <Button variant="secondary" to={`/projects/${result.project.id}`}>Go to project</Button>
        <Button variant="secondary" onClick={onRegenerate} disabled={busy}>
          {busy ? "Generating…" : "Regenerate"}
        </Button>
      </div>
    </section>
  );
}
