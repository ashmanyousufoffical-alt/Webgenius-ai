import { Copy, ExternalLink, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import { BUSINESS_TYPES, type Project } from "@/lib/api";
import { formatEdited } from "@/lib/format";

import { ProjectThumbnail } from "./ProjectThumbnail";

/** Fallback gradient for projects with no generated content yet. Colors follow the business type. */
const THUMB: Record<string, [string, string]> = {
  business: ["#bfdbfe", "#c7d2fe"],
  bakery: ["#e9d5ff", "#fde68a"],
  restaurant: ["#fecaca", "#fed7aa"],
  portfolio: ["#d9f99d", "#a7f3d0"],
  agency: ["#fbcfe8", "#ddd6fe"],
  ecommerce: ["#fde68a", "#fbcfe8"],
  education: ["#bae6fd", "#bbf7d0"],
  blog: ["#e2e8f0", "#cbd5e1"],
  personal: ["#ddd6fe", "#bae6fd"],
  other: ["#e2e8f0", "#e9d5ff"],
};

const actionClass =
  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50";

export function ProjectCard({
  project,
  busy,
  onDuplicate,
  onDelete,
}: {
  project: Project;
  busy: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [from, to] = THUMB[project.business_type] ?? THUMB.other;
  const typeLabel =
    BUSINESS_TYPES.find((t) => t.value === project.business_type)?.label ?? project.business_type;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Link
        to={`/projects/${project.id}`}
        aria-label={`Open ${project.name}`}
        className="block h-36 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
      >
        <ProjectThumbnail
          project={project}
          fallback={
            <div
              className="flex h-full items-center justify-center"
              style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
            >
              <span aria-hidden className="text-4xl font-bold text-white/90 drop-shadow">
                {project.name.trim().charAt(0).toUpperCase()}
              </span>
            </div>
          }
        />
      </Link>
      <div className="p-4">
        <h3 className="truncate font-semibold text-slate-900" title={project.name}>
          {project.name}
        </h3>
        <p className="mt-0.5 text-sm text-slate-500">
          {typeLabel} · {formatEdited(project.updated_at)}
        </p>
        <div className="-mx-1 mt-3 flex flex-wrap gap-1">
          <Link to={`/projects/${project.id}`} className={actionClass}>
            <ExternalLink aria-hidden className="h-4 w-4" />
            Open
          </Link>
          <button type="button" onClick={onDuplicate} disabled={busy} className={actionClass}>
            <Copy aria-hidden className="h-4 w-4" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={busy}
            className={`${actionClass} hover:!bg-red-50 hover:!text-red-700`}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
