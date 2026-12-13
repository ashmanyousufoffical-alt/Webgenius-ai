import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError, type SiteTemplate } from "@/lib/api";
import { useProjectsStore } from "@/store/projectsStore";

interface Props {
  template: SiteTemplate;
  open: boolean;
  onClose: () => void;
  /** When set, the template goes into this existing project instead of a new one. */
  project?: { id: number; name: string } | null;
}

export function UseTemplateDialog({ template, open, onClose, project }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={project ? `Use "${template.name}" for ${project.name}` : `Use "${template.name}"`}>
      <Body template={template} onClose={onClose} project={project} />
    </Modal>
  );
}

function Body({ template, onClose, project }: Omit<Props, "open">) {
  const navigate = useNavigate();
  const upsert = useProjectsStore((s) => s.upsert);
  const [name, setName] = useState(template.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const finish = (p: Awaited<ReturnType<typeof api.templates.use>>) => {
    upsert(p);
    navigate(`/projects/${p.id}/edit`);
  };

  const run = async (replace: boolean) => {
    setBusy(true); setError(null);
    try {
      finish(project ? await api.templates.apply(template.id, project.id, replace) : await api.templates.use(template.id, { name }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && project && !replace) setNeedsConfirm(true);
      else setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => { e.preventDefault(); void run(false); };

  if (needsConfirm && project) {
    return (
      <div className="space-y-4">
        <Alert>{project.name} already has content. Using this template will replace all of its pages and colors. This can't be undone.</Alert>
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Keep my content</Button>
          <Button onClick={() => void run(true)} disabled={busy}>{busy ? "Replacing…" : "Replace content"}</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {project ? (
        <p className="text-sm text-slate-600">The template's pages and colors will be added to <strong>{project.name}</strong>. Then you can edit everything.</p>
      ) : (
        <>
          <p className="text-sm text-slate-600">This creates a new project with the template's pages and colors. Then you can edit everything.</p>
          <TextField label="Project name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required />
        </>
      )}
      {error && <Alert>{error}</Alert>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" type="button" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button type="submit" disabled={busy || (!project && !name.trim())}>{busy ? "Working…" : project ? "Use template" : "Create project"}</Button>
      </div>
    </form>
  );
}
