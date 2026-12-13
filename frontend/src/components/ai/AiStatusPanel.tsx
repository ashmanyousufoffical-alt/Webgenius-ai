import { Bot, CheckCircle2, CircleAlert, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/Button";
import type { AIStatus, ProviderName, ProviderStatus } from "@/lib/api";

const STATE_TEXT: Record<ProviderStatus["state"], string> = {
  ready: "Ready",
  unavailable: "Not reachable",
  model_missing: "Model not installed",
};

function ProviderRow({ p, selected }: { p: ProviderStatus; selected: boolean }) {
  const ready = p.state === "ready";
  return (
    <li className="rounded-xl border border-slate-200 p-3" data-testid={`provider-${p.name}`}>
      <div className="flex items-start gap-2">
        {ready ? (
          <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
        ) : (
          <CircleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {p.label}
            {selected && <span className="ml-2 text-xs font-medium text-brand-700">selected</span>}
          </p>
          <p className="text-xs font-medium text-slate-500">
            {STATE_TEXT[p.state]}
            {p.model ? ` · ${p.model}` : ""}
          </p>
          <p className="mt-1 text-xs text-slate-600">{p.message}</p>
        </div>
      </div>
    </li>
  );
}

export function AiStatusPanel({
  status,
  loading,
  error,
  selected,
  onRefresh,
}: {
  status: AIStatus | null;
  loading: boolean;
  error: string | null;
  selected: ProviderName;
  onRefresh: () => void;
}) {
  return (
    <section
      aria-labelledby="ai-status-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="ai-status-heading" className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Bot aria-hidden className="h-4 w-4 text-brand-600" />
          AI status
        </h2>
        <Button variant="ghost" onClick={onRefresh} disabled={loading} aria-label="Check AI status again">
          <RefreshCw aria-hidden className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>
      <div className="mt-3" aria-live="polite">
        {loading && !status ? (
          <p className="text-sm text-slate-500">Checking…</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : status ? (
          <ul className="space-y-2">
            {status.providers.map((p) => (
              <ProviderRow key={p.name} p={p} selected={p.name === selected} />
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
