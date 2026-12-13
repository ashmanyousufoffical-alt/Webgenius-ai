import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Download, Eye, LayoutTemplate, Pencil, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";

import { AppHeader } from "@/components/layout/AppHeader";
import { ExportDialog } from "@/components/export/ExportDialog";
import { ConfirmDeleteDialog } from "@/components/projects/ConfirmDeleteDialog";
import {
  ProjectFields,
  projectSchema,
  type ProjectFormValues,
} from "@/components/projects/ProjectFields";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { api, ApiError, type BusinessType, type Project } from "@/lib/api";
import { useProjectsStore } from "@/store/projectsStore";

export default function ProjectSettingsPage() {
  const { id } = useParams();
  const projectId = Number(id);
  const [project, setProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState<{ message: string; notFound: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProject(null);
    setLoadError(null);
    if (!Number.isInteger(projectId)) {
      setLoadError({ message: "Project not found", notFound: true });
      return;
    }
    api.projects
      .get(projectId)
      .then((p) => !cancelled && setProject(p))
      .catch(
        (e) =>
          !cancelled &&
          setLoadError({
            message: e instanceof Error ? e.message : "Could not load the project",
            notFound: e instanceof ApiError && e.status === 404,
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main>
        <Container className="max-w-3xl py-10">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Back to dashboard
          </Link>

          {loadError ? (
            <div className="mt-6 space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">
                {loadError.notFound ? "Project not found" : "Something went wrong"}
              </h1>
              <Alert>{loadError.message}</Alert>
            </div>
          ) : !project ? (
            <p role="status" className="mt-6 text-slate-500">
              Loading…
            </p>
          ) : (
            <Content key={project.id} project={project} onSaved={setProject} />
          )}
        </Container>
      </main>
    </div>
  );
}

function Content({ project, onSaved }: { project: Project; onSaved: (p: Project) => void }) {
  const upsert = useProjectsStore((s) => s.upsert);
  const remove = useProjectsStore((s) => s.remove);
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project.name,
      business_type: project.business_type,
      description: project.description,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setSaved(false);
    try {
      const updated = await api.projects.update(project.id, {
        ...values,
        business_type: values.business_type as BusinessType,
      });
      upsert(updated);
      onSaved(updated);
      reset({
        name: updated.name,
        business_type: updated.business_type,
        description: updated.description,
      });
      setSaved(true);
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Could not save changes");
    }
  });

  return (
    <>
      <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">{project.name}</h1>
      <p className="mt-1 text-slate-600">Project settings</p>

      <section aria-labelledby="details-heading" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 id="details-heading" className="text-lg font-semibold text-slate-900">
          Details
        </h2>
        <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
          {serverError && <Alert>{serverError}</Alert>}
          {saved && <Alert kind="success">Changes saved.</Alert>}
          <ProjectFields register={register} errors={errors} />
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </section>

      <section aria-labelledby="pages-heading" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 id="pages-heading" className="text-lg font-semibold text-slate-900">
          Pages
        </h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {project.pages.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="font-medium text-slate-800">{p.title}</span>
              <span className="text-slate-500">/{p.slug}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button to={`/projects/${project.id}/generate`}>
            <Wand2 aria-hidden className="h-4 w-4" />
            Generate with AI
          </Button>
          <Button to={`/projects/${project.id}/edit`}>
            <Pencil aria-hidden className="h-4 w-4" />
            Edit site
          </Button>
          <Button to={`/templates?project=${project.id}`} variant="secondary">
            <LayoutTemplate aria-hidden className="h-4 w-4" />
            Use a template
          </Button>
          <Button to={`/projects/${project.id}/preview`} variant="secondary">
            <Eye aria-hidden className="h-4 w-4" />
            Preview site
          </Button>
          <Button variant="secondary" onClick={() => setExportOpen(true)}>
            <Download aria-hidden className="h-4 w-4" />
            Export
          </Button>
        </div>
      </section>

      <section aria-labelledby="danger-heading" className="mt-6 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <h2 id="danger-heading" className="text-lg font-semibold text-red-700">
          Delete this website
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Permanently removes the website and all of its pages.
        </p>
        <div className="mt-4">
          <Button
            onClick={() => setConfirmingDelete(true)}
            className="!bg-red-600 hover:!bg-red-700 focus-visible:!ring-red-500"
          >
            Delete website
          </Button>
        </div>
      </section>

      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} projectId={project.id} projectName={project.name} />

      <ConfirmDeleteDialog
        projectName={confirmingDelete ? project.name : null}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={async () => {
          await remove(project.id);
          navigate("/dashboard", { replace: true });
        }}
      />
    </>
  );
}
