import { FolderOpen, LayoutTemplate, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/layout/AppHeader";
import { ConfirmDeleteDialog } from "@/components/projects/ConfirmDeleteDialog";
import { CreateProjectDialog } from "@/components/projects/CreateProjectDialog";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { Project } from "@/lib/api";
import { StaticNotice } from "@/static/ui/StaticNotice";
import { IS_STATIC } from "@/static/mode";
import { useAuthStore } from "@/store/authStore";
import { useProjectsStore } from "@/store/projectsStore";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { status, projects, error, load, duplicate, remove } = useProjectsStore();
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDuplicate = async (project: Project) => {
    setBusyId(project.id);
    setActionError(null);
    try {
      await duplicate(project.id);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not duplicate the website");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main>
        <Container className="py-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                {IS_STATIC ? "Your websites" : `Welcome, ${user?.name}`}
              </h1>
              <p className="mt-1 text-slate-600">Your websites live here.</p>
            </div>
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus aria-hidden className="h-4 w-4" />
              Create New Website
            </Button>
          </div>

          {IS_STATIC && (
            <div className="mt-6">
              <StaticNotice />
            </div>
          )}

          <section aria-labelledby="recent-heading" className="mt-10">
            <h2 id="recent-heading" className="text-lg font-semibold text-slate-900">
              Recent projects
            </h2>

            {actionError && (
              <div className="mt-4">
                <Alert>{actionError}</Alert>
              </div>
            )}

            {status === "loading" || status === "idle" ? (
              <p role="status" className="mt-4 text-slate-500">
                Loading your websites…
              </p>
            ) : status === "error" ? (
              <div className="mt-4 space-y-3">
                <Alert>{error}</Alert>
                <Button variant="secondary" onClick={() => void load()}>
                  Try again
                </Button>
              </div>
            ) : projects.length === 0 ? (
              <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <FolderOpen aria-hidden className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">No websites yet</h3>
                <p className="mt-1 max-w-sm text-sm text-slate-600">
                  Create your first website to get started.
                </p>
                <div className="mt-5">
                  <Button onClick={() => setCreating(true)}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Create New Website
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((p) => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    busy={busyId === p.id}
                    onDuplicate={() => void handleDuplicate(p)}
                    onDelete={() => setToDelete(p)}
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="templates-heading" className="mt-10">
            <h2 id="templates-heading" className="text-lg font-semibold text-slate-900">
              Templates
            </h2>
            <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <LayoutTemplate aria-hidden className="h-5 w-5" />
                </span>
                <p className="text-slate-700">
                  Browse starter designs for bakeries, portfolios, shops and more.
                </p>
              </div>
              <Button to="/templates" variant="secondary">
                Browse templates
              </Button>
            </div>
          </section>
        </Container>
      </main>

      <CreateProjectDialog open={creating} onClose={() => setCreating(false)} />
      <ConfirmDeleteDialog
        projectName={toDelete?.name ?? null}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          await remove(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
}
