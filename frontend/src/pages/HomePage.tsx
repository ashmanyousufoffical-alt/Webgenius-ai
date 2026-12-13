import { Sparkles } from "lucide-react";
import { useEffect } from "react";

import { useSystemStore } from "@/store/systemStore";

export default function HomePage() {
  const { status, health, error, refresh } = useSystemStore();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <div className="mb-6 flex items-center gap-2 text-brand-600">
        <Sparkles aria-hidden className="h-6 w-6" />
        <span className="text-lg font-semibold">WebGenius AI</span>
      </div>
      <h1 className="text-4xl font-bold tracking-tight">Build Your Website with AI</h1>
      <p className="mt-3 text-slate-600">
        Foundation (Phase 1). The landing page, auth and builder arrive in later phases.
      </p>

      <section
        aria-live="polite"
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-sm font-semibold text-slate-500">Backend status</h2>
        {status === "loading" && <p className="mt-2">Checking…</p>}
        {status === "error" && <p className="mt-2 text-red-600">{error}</p>}
        {status === "ready" && health && (
          <dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-slate-500">API</dt>
            <dd>{health.status}</dd>
            <dt className="text-slate-500">Database</dt>
            <dd>{health.database}</dd>
            <dt className="text-slate-500">AI provider</dt>
            <dd>{health.ai_provider}</dd>
          </dl>
        )}
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          Re-check
        </button>
      </section>
    </main>
  );
}
