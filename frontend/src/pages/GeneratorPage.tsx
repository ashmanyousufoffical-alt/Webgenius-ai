import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Wand2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import { AiStatusPanel } from "@/components/ai/AiStatusPanel";
import { GenerationResultPanel } from "@/components/ai/GenerationResultPanel";
import { AppHeader } from "@/components/layout/AppHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import {
  api,
  ApiError,
  BUSINESS_TYPES,
  type AIStatus,
  type BusinessType,
  type DesignStyle,
  type GenerationResult,
  type PageContent,
  type Project,
  type ProviderName,
} from "@/lib/api";
import {
  EXAMPLE_PROMPTS,
  PAGE_OPTIONS,
  PRESETS,
  SECTION_OPTIONS,
  STYLE_OPTIONS,
  type Preset,
} from "@/lib/generatorPresets";
import { useProjectsStore } from "@/store/projectsStore";

const types = BUSINESS_TYPES.map((t) => t.value) as [string, ...string[]];
const styles = STYLE_OPTIONS.map((s) => s.value) as [string, ...string[]];

const schema = z.object({
  business_name: z.string().trim().min(1, "Enter the website or business name").max(100, "Name is too long"),
  business_type: z.enum(types),
  description: z
    .string()
    .trim()
    .min(10, "Describe your website in at least 10 characters")
    .max(2000, "Description is too long"),
  colors: z.string().trim().max(100, "Keep colors under 100 characters"),
  style: z.enum(styles),
  instructions: z.string().trim().max(1000, "Keep instructions under 1000 characters"),
});
type FormValues = z.infer<typeof schema>;

interface Failure {
  message: string;
  provider: ProviderName;
  status: number;
  replace: boolean;
}

function CheckboxGroup({
  legend,
  hint,
  options,
  selected,
  onToggle,
}: {
  legend: string;
  hint?: string;
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-700">{legend}</legend>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-600"
                checked={on}
                onChange={() => onToggle(o.value)}
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function GeneratorPage() {
  const { id } = useParams();
  const projectId = Number(id);
  const upsert = useProjectsStore((s) => s.upsert);

  const [project, setProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiError, setAiError] = useState<string | null>(null);
  const [provider, setProvider] = useState<ProviderName>("mock");
  const providerChosen = useRef(false);

  const [pages, setPages] = useState<string[]>(["About", "Contact"]);
  const [sections, setSections] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pendingReplace, setPendingReplace] = useState<{ values: FormValues; provider: ProviderName } | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [resultPages, setResultPages] = useState<PageContent[] | null>(null);
  const lastRun = useRef<{ values: FormValues; provider: ProviderName } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: "",
      business_type: "business",
      description: "",
      colors: "",
      style: "modern",
      instructions: "",
    },
  });

  // Load the project and prefill the form from it.
  useEffect(() => {
    let cancelled = false;
    if (!Number.isInteger(projectId)) {
      setLoadError("Project not found");
      return;
    }
    api.projects
      .get(projectId)
      .then((p) => {
        if (cancelled) return;
        setProject(p);
        reset({
          business_name: p.name,
          business_type: p.business_type,
          description: p.description,
          colors: "",
          style: "modern",
          instructions: "",
        });
      })
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : "Could not load the project"));
    return () => {
      cancelled = true;
    };
  }, [projectId, reset]);

  const loadStatus = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const s = await api.ai.status();
      setAiStatus(s);
      // Pick the server's default only if it can actually run; the user can always change it.
      if (!providerChosen.current) {
        const def = s.providers.find((p) => p.name === s.default_provider);
        setProvider(def && def.state === "ready" ? def.name : "mock");
      }
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Could not check the AI status");
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const toggle = (list: string[], setList: (v: string[]) => void) => (value: string) =>
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const applyPreset = (p: Preset) => {
    setValue("business_type", p.type, { shouldDirty: true });
    setValue("description", p.description, { shouldDirty: true, shouldValidate: true });
    setValue("colors", p.colors, { shouldDirty: true });
    setValue("style", p.style, { shouldDirty: true });
    setPages(p.pages);
    setSections([]);
  };

  const applyExample = (text: string) => {
    setValue("description", text, { shouldDirty: true, shouldValidate: true });
    if (/purple and cream/i.test(text)) setValue("colors", "purple and cream", { shouldDirty: true });
  };

  const run = async (values: FormValues, chosen: ProviderName, replace: boolean) => {
    setSubmitting(true);
    setFailure(null);
    setPendingReplace(null);
    lastRun.current = { values, provider: chosen };
    try {
      const res = await api.ai.generate({
        ...values,
        business_type: values.business_type as BusinessType,
        style: values.style as DesignStyle,
        pages: ["Home", ...pages],
        sections,
        project_id: projectId,
        provider: chosen,
        replace_existing: replace,
      });
      upsert(res.project);
      setProject(res.project);
      setResult(res);
      setResultPages(null);
      void Promise.all(res.project.pages.map((p) => api.pages.get(p.id)))
        .then(setResultPages)
        .catch(() => setResultPages([]));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && /replace/i.test(e.message)) {
        setPendingReplace({ values, provider: chosen });
      } else {
        setFailure({
          message: e instanceof Error ? e.message : "Something went wrong",
          provider: chosen,
          status: e instanceof ApiError ? e.status : 0,
          replace,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = handleSubmit((values) => run(values, provider, false));

  const regenerate = async () => {
    setSubmitting(true);
    setFailure(null);
    try {
      const res = await api.ai.regenerate(projectId, provider);
      upsert(res.project);
      setResult(res);
      setResultPages(null);
      void Promise.all(res.project.pages.map((p) => api.pages.get(p.id)))
        .then(setResultPages)
        .catch(() => setResultPages([]));
    } catch (e) {
      setFailure({
        message: e instanceof Error ? e.message : "Something went wrong",
        provider,
        status: e instanceof ApiError ? e.status : 0,
        replace: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const ollama = aiStatus?.providers.find((p) => p.name === "ollama");
  const ollamaReady = ollama?.state === "ready";
  const canSuggestMock = failure && failure.provider === "ollama" && [0, 502, 503, 504].includes(failure.status);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main>
        <Container className="py-10">
          <Link
            to={`/projects/${projectId}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Back to project
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">AI website generator</h1>
          <p className="mt-1 text-slate-600">
            Describe the website you want{project ? ` for ${project.name}` : ""}.
          </p>

          {loadError ? (
            <div className="mt-6">
              <Alert>{loadError}</Alert>
            </div>
          ) : !project ? (
            // Show the form only once the project has loaded and prefilled it, so nothing the
            // user types can be overwritten by the late prefill.
            <p role="status" className="mt-8 text-slate-500">
              Loading…
            </p>
          ) : (
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
              <div className="space-y-6">
                <section aria-labelledby="presets-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 id="presets-heading" className="text-base font-semibold text-slate-900">
                    Start from a preset
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.type}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-brand-500 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </section>

                <form
                  onSubmit={onSubmit}
                  noValidate
                  aria-label="Website generator form"
                  className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Website or business name" error={errors.business_name?.message} {...register("business_name")} />
                    <SelectField
                      label="Business type"
                      options={BUSINESS_TYPES}
                      error={errors.business_type?.message}
                      {...register("business_type")}
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                      Website description
                    </label>
                    <textarea
                      id="description"
                      rows={5}
                      aria-invalid={errors.description ? true : undefined}
                      className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      {...register("description")}
                    />
                    {errors.description && (
                      <p role="alert" className="mt-1.5 text-sm text-red-600">
                        {errors.description.message}
                      </p>
                    )}
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer font-medium text-brand-700">Example prompts</summary>
                      <ul className="mt-2 space-y-2">
                        {EXAMPLE_PROMPTS.map((t) => (
                          <li key={t}>
                            <button
                              type="button"
                              onClick={() => applyExample(t)}
                              className="w-full rounded-lg border border-slate-200 p-2 text-left text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                            >
                              {t}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                      label="Preferred colors"
                      hint='For example "purple and cream".'
                      error={errors.colors?.message}
                      {...register("colors")}
                    />
                    <SelectField label="Design style" options={STYLE_OPTIONS} error={errors.style?.message} {...register("style")} />
                  </div>

                  <CheckboxGroup
                    legend="Pages"
                    hint="Home is always included."
                    options={PAGE_OPTIONS.map((p) => ({ value: p, label: p }))}
                    selected={pages}
                    onToggle={toggle(pages, setPages)}
                  />
                  <CheckboxGroup
                    legend="Sections on the home page"
                    hint="Leave all unchecked and we will choose sensible ones. The navigation bar and footer are always added."
                    options={SECTION_OPTIONS}
                    selected={sections}
                    onToggle={toggle(sections, setSections)}
                  />

                  <div>
                    <label htmlFor="instructions" className="block text-sm font-medium text-slate-700">
                      Additional instructions <span className="font-normal text-slate-500">(optional)</span>
                    </label>
                    <textarea
                      id="instructions"
                      rows={3}
                      className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      {...register("instructions")}
                    />
                    {errors.instructions && (
                      <p role="alert" className="mt-1.5 text-sm text-red-600">
                        {errors.instructions.message}
                      </p>
                    )}
                  </div>

                  <fieldset>
                    <legend className="text-sm font-medium text-slate-700">Generate with</legend>
                    <div className="mt-2 space-y-2">
                      {aiStatus?.providers.map((p) => {
                        const disabled = p.state !== "ready";
                        return (
                          <label
                            key={p.name}
                            className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                              provider === p.name ? "border-brand-500 bg-brand-50" : "border-slate-200"
                            } ${disabled ? "opacity-60" : "cursor-pointer"}`}
                          >
                            <input
                              type="radio"
                              name="provider"
                              value={p.name}
                              checked={provider === p.name}
                              disabled={disabled}
                              onChange={() => {
                                providerChosen.current = true;
                                setProvider(p.name);
                              }}
                              className="mt-0.5 h-4 w-4 accent-brand-600"
                            />
                            <span>
                              <span className="font-semibold text-slate-900">{p.label}</span>
                              {disabled && <span className="block text-slate-600">Unavailable right now. See the AI status panel.</span>}
                              {p.name === "mock" && (
                                <span className="block text-slate-600">
                                  Ready-made sample text for testing. It does not use AI.
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                      {!aiStatus && !aiLoading && (
                        <p className="text-sm text-slate-600">Could not check the AI status. The sample generator will be used.</p>
                      )}
                    </div>
                    {aiStatus && !ollamaReady && (
                      <div className="mt-3">
                        <Alert kind="info">
                          Local AI (Ollama) is not available, so only the sample generator can be used. {ollama?.message}
                        </Alert>
                      </div>
                    )}
                  </fieldset>

                  {failure && (
                    <div className="space-y-3">
                      <Alert>{failure.message}</Alert>
                      {canSuggestMock && (
                        <Button
                          variant="secondary"
                          disabled={submitting || !lastRun.current}
                          onClick={() => lastRun.current && void run(lastRun.current.values, "mock", failure.replace)}
                        >
                          Use the sample generator instead (not AI)
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <Button type="submit" size="lg" disabled={submitting || !project}>
                      <Wand2 aria-hidden className="h-4 w-4" />
                      {submitting ? "Generating…" : "Generate Website"}
                    </Button>
                    {submitting && provider === "ollama" && (
                      <p role="status" className="text-sm text-slate-600">
                        Local AI can take up to a minute. Please keep this page open.
                      </p>
                    )}
                  </div>
                </form>

                {result && (
                  <GenerationResultPanel
                    result={result}
                    pages={resultPages}
                    busy={submitting}
                    onRegenerate={() => void regenerate()}
                  />
                )}
              </div>

              <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
                <AiStatusPanel
                  status={aiStatus}
                  loading={aiLoading}
                  error={aiError}
                  selected={provider}
                  onRefresh={() => void loadStatus()}
                />
              </aside>
            </div>
          )}
        </Container>
      </main>

      <Modal open={pendingReplace !== null} onClose={() => setPendingReplace(null)} title="Replace the existing website?">
        <div className="space-y-4">
          <p className="text-slate-600">
            This project already has content. Generating again will replace all of its pages. This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPendingReplace(null)}>
              Cancel
            </Button>
            <Button onClick={() => pendingReplace && void run(pendingReplace.values, pendingReplace.provider, true)}>
              Replace and generate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
