/**
 * An in-browser implementation of the WebGenius REST API (same paths, status codes and JSON
 * shapes as the FastAPI backend), so the React app does not need to know whether it talks to
 * a server or to this file. Only the sample generator exists here; nothing leaves the browser.
 */
import assets from "../data/templates.json";
import { ExportError, buildExport, toZip, type ExportFormat } from "../exporter/exporter";
import { InputError, generateSample, parseGenerationInput } from "../generator";
import { parseSection, parseSections, parseTheme, SpecError } from "../spec";
import { BUSINESS_TYPES } from "../generator/texts";
import { clearAll, isPersistent, loadState, saveState, type State, type StoredProject } from "./store";

export const MAX_PROJECTS = 100;
const MAX_PAGE_BYTES = 1_000_000;
const MAX_PAGES_PER_PROJECT = 8;

interface Template {
  id: string; name: string; category: string; description: string; business_type: string;
  tags: string[]; notes: string[]; theme: Record<string, unknown>;
  pages: { title: string; slug: string; sections: unknown[] }[];
}
const TEMPLATES = assets as unknown as Template[];

class HttpError extends Error {
  constructor(public status: number, public detail: string) {
    super(detail);
  }
}

const now = () => new Date().toISOString();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const clone = <T,>(v: T): T => structuredClone(v);
const cps = (s: string) => Array.from(s).length;

function text(v: unknown, field: string, min: number, max: number, opts: { optional?: boolean } = {}): string | undefined {
  if (v === undefined || v === null) {
    if (opts.optional) return undefined;
    throw new HttpError(422, `${field}: field required`);
  }
  if (typeof v !== "string") throw new HttpError(422, `${field} must be text`);
  const s = v.trim();
  if (min > 0 && !s) throw new HttpError(422, "Name cannot be blank");
  if (cps(s) > max) throw new HttpError(422, `${field} is too long (max ${max} characters)`);
  return s;
}
function businessType(v: unknown): string {
  if (!(BUSINESS_TYPES as readonly string[]).includes(v as string)) throw new HttpError(422, "business_type is not a known type");
  return v as string;
}
const rec = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function projectOut(p: StoredProject) {
  return {
    id: p.id, name: p.name, business_type: p.business_type, description: p.description, theme: p.theme,
    created_at: p.created_at, updated_at: p.updated_at,
    pages: [...p.pages].sort((a, b) => a.position - b.position).map((g) => ({ id: g.id, title: g.title, slug: g.slug, position: g.position })),
  };
}
function findProject(s: State, id: number): StoredProject {
  const p = s.projects.find((x) => x.id === id);
  if (!p) throw new HttpError(404, "Project not found");
  return p;
}
function findPage(s: State, id: number) {
  for (const p of s.projects) {
    const page = p.pages.find((g) => g.id === id);
    if (page) return { project: p, page };
  }
  throw new HttpError(404, "Page not found");
}
function ensureRoom(s: State) {
  if (s.projects.length >= MAX_PROJECTS) throw new HttpError(409, `You have reached the limit of ${MAX_PROJECTS} projects`);
}
const hasContent = (p: StoredProject) => p.pages.some((g) => Array.isArray(g.content.sections) && g.content.sections.length > 0);
const intId = (v: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(422, "Input should be a valid integer");
  return n;
};

function newPages(s: State, pages: { title: string; slug: string; sections: unknown[] }[]) {
  return pages.map((p, i) => ({
    id: s.nextPageId++, title: p.title, slug: p.slug, position: i, content: { sections: clone(p.sections) }, updated_at: now(),
  }));
}

function applySpec(s: State, project: StoredProject, spec: { theme: unknown; pages: { title: string; slug: string; sections: unknown[] }[] }) {
  project.theme = clone(spec.theme) as Record<string, unknown>;
  project.pages = newPages(s, spec.pages);
  project.updated_at = now();
}

function runGeneration(s: State, project: StoredProject, rawReq: unknown, provider: unknown) {
  if (provider !== undefined && provider !== null && provider !== "mock") {
    throw new HttpError(503, "Only the sample generator is available in the online edition. It is not AI.");
  }
  let req;
  try {
    req = parseGenerationInput(rawReq);
  } catch (e) {
    if (e instanceof InputError) throw new HttpError(422, e.message);
    throw e;
  }
  const { spec, warnings } = generateSample(req);
  applySpec(s, project, spec);
  s.lastGeneration[String(project.id)] = req;
  return {
    generation_id: s.nextGenerationId++, provider: "mock", model: null, is_real_ai: false, warnings, project: projectOut(project),
  };
}

// --- "improve section" for the sample generator: shorten only (port of providers/mock.py) ---
function firstSentence(t: string): string {
  const m = /^(.+?[.!?])\s+\S/.exec(t.trim());
  return m ? m[1] : t;
}
function shorten(v: unknown): unknown {
  if (typeof v === "string") return firstSentence(v);
  if (Array.isArray(v)) return v.map(shorten);
  if (typeof v === "object" && v !== null) {
    const keep = new Set(["href", "icon", "url", "image_url"]);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, keep.has(k) ? x : shorten(x)]));
  }
  return v;
}

type Handler = (ctx: { s: State; m: RegExpMatchArray; body: Record<string, unknown>; query: URLSearchParams }) => Promise<Response> | Response;
interface Route { method: string; re: RegExp; write: boolean; run: Handler }
const routes: Route[] = [];
const route = (method: string, pattern: string, write: boolean, run: Handler) =>
  routes.push({ method, re: new RegExp("^" + pattern + "$"), write, run });

const GUEST = () => ({ id: 1, name: "You", email: "", created_at: "2026-01-01T00:00:00Z" });

route("GET", "/health", false, () =>
  json(200, { status: isPersistent() ? "ok" : "degraded", environment: "static", database: isPersistent() ? "ok" : "error", ai_provider: "mock" }),
);
route("GET", "/auth/me", false, () => json(200, GUEST()));
route("POST", "/auth/logout", false, () => new Response(null, { status: 204 }));
route("POST", "/auth/(login|register)", false, () => json(404, { detail: "This edition has no accounts. Your projects are saved in this browser." }));
route("PUT", "/account", false, () => json(404, { detail: "This edition has no accounts." }));
route("POST", "/account/password", false, () => json(404, { detail: "This edition has no accounts." }));

route("GET", "/projects", false, ({ s }) =>
  json(200, [...s.projects].sort((a, b) => (a.updated_at === b.updated_at ? b.id - a.id : a.updated_at < b.updated_at ? 1 : -1)).map(projectOut)),
);
route("POST", "/projects", true, ({ s, body }) => {
  const name = text(body.name, "name", 1, 100) as string;
  const type = businessType(body.business_type ?? "business");
  const description = text(body.description ?? "", "description", 0, 2000) as string;
  ensureRoom(s);
  const t = now();
  const p: StoredProject = {
    id: s.nextProjectId++, name, business_type: type, description, theme: null, created_at: t, updated_at: t,
    pages: [{ id: s.nextPageId++, title: "Home", slug: "home", position: 0, content: { sections: [] }, updated_at: t }],
  };
  s.projects.push(p);
  return json(201, projectOut(p));
});
route("GET", "/projects/(\\d+)", false, ({ s, m }) => json(200, projectOut(findProject(s, intId(m[1])))));
route("PUT", "/projects/(\\d+)", true, ({ s, m, body }) => {
  const p = findProject(s, intId(m[1]));
  if (body.name !== undefined && body.name !== null) p.name = text(body.name, "name", 1, 100) as string;
  if (body.business_type !== undefined && body.business_type !== null) p.business_type = businessType(body.business_type);
  if (body.description !== undefined && body.description !== null) p.description = text(body.description, "description", 0, 2000) as string;
  if (body.theme !== undefined && body.theme !== null) {
    try {
      p.theme = { ...parseTheme(body.theme) };
    } catch (e) {
      if (e instanceof SpecError) throw new HttpError(422, e.message);
      throw e;
    }
  }
  p.updated_at = now();
  return json(200, projectOut(p));
});
route("POST", "/projects/(\\d+)/duplicate", true, ({ s, m }) => {
  const src = findProject(s, intId(m[1]));
  ensureRoom(s);
  const t = now();
  const copy: StoredProject = {
    id: s.nextProjectId++, name: Array.from(src.name).slice(0, 100 - " (copy)".length).join("") + " (copy)",
    business_type: src.business_type, description: src.description, theme: null, created_at: t, updated_at: t,
    pages: src.pages.map((g) => ({ id: s.nextPageId++, title: g.title, slug: g.slug, position: g.position, content: clone(g.content), updated_at: t })),
  };
  s.projects.push(copy);
  return json(201, projectOut(copy));
});
route("DELETE", "/projects/(\\d+)", true, ({ s, m }) => {
  const p = findProject(s, intId(m[1]));
  s.projects = s.projects.filter((x) => x !== p);
  delete s.lastGeneration[String(p.id)];
  return new Response(null, { status: 204 });
});

const pageOut = (project: StoredProject, g: StoredProject["pages"][number]) => ({
  id: g.id, project_id: project.id, title: g.title, slug: g.slug, position: g.position, content: g.content, updated_at: g.updated_at,
});
route("GET", "/pages/(\\d+)", false, ({ s, m }) => {
  const { project, page } = findPage(s, intId(m[1]));
  return json(200, pageOut(project, page));
});
route("PUT", "/pages/(\\d+)", true, ({ s, m, body }) => {
  const { project, page } = findPage(s, intId(m[1]));
  if (body.title !== undefined && body.title !== null) page.title = text(body.title, "title", 1, 100) as string;
  if (body.content !== undefined && body.content !== null) {
    if (JSON.stringify(body.content).length > MAX_PAGE_BYTES) throw new HttpError(422, "Page content is too large");
    try {
      page.content = { sections: parseSections(rec(body.content).sections, "sections") };
    } catch (e) {
      if (e instanceof SpecError) throw new HttpError(422, `Invalid page content at '${e.message.split(":")[0]}': ${e.message.split(": ").slice(1).join(": ")}`);
      throw e;
    }
  }
  page.updated_at = now();
  project.updated_at = page.updated_at;
  return json(200, pageOut(project, page));
});

const findTemplate = (id: string) => {
  const t = TEMPLATES.find((x) => x.id === decodeURIComponent(id));
  if (!t) throw new HttpError(404, "Template not found");
  return t;
};
route("GET", "/templates", false, () => json(200, TEMPLATES));
route("GET", "/templates/([^/]+)", false, ({ m }) => json(200, findTemplate(m[1])));
route("POST", "/templates/([^/]+)/use", true, ({ s, m, body }) => {
  const t = findTemplate(m[1]);
  const name = text(body.name ?? null, "name", 0, 100, { optional: true }) || undefined;
  const description = text(body.description ?? "", "description", 0, 2000) as string;
  ensureRoom(s);
  const stamp = now();
  const p: StoredProject = {
    id: s.nextProjectId++, name: name ?? t.name, business_type: t.business_type, description, theme: clone(t.theme),
    created_at: stamp, updated_at: stamp, pages: newPages(s, t.pages),
  };
  s.projects.push(p);
  return json(201, projectOut(p));
});
route("POST", "/templates/([^/]+)/apply", true, ({ s, m, body }) => {
  const t = findTemplate(m[1]);
  const p = findProject(s, intId(String(body.project_id)));
  if (hasContent(p) && body.replace_existing !== true) {
    throw new HttpError(409, "This project already has content. Confirm that you want to replace it.");
  }
  applySpec(s, p, { theme: t.theme, pages: t.pages });
  return json(200, projectOut(p));
});

route("GET", "/ai/status", false, () =>
  json(200, {
    default_provider: "mock",
    providers: [
      { name: "mock", label: "Sample generator (not AI)", is_real_ai: false, state: "ready", message: "Always available. Produces ready-made sample content, not real AI output.", model: null },
      { name: "ollama", label: "Ollama (local AI)", is_real_ai: true, state: "unavailable", message: "Not available in the online edition. Run WebGenius AI on your own computer to use Ollama.", model: null },
    ],
  }),
);
route("POST", "/ai/generate", true, ({ s, body }) => {
  const p = findProject(s, intId(String(body.project_id)));
  if (hasContent(p) && body.replace_existing !== true) {
    throw new HttpError(409, "This website already has content. Generating again will replace it. Confirm to replace it.");
  }
  return json(200, runGeneration(s, p, body, body.provider));
});
route("POST", "/ai/regenerate", true, ({ s, body }) => {
  const p = findProject(s, intId(String(body.project_id)));
  const last = s.lastGeneration[String(p.id)];
  if (!last) throw new HttpError(409, "There is nothing to regenerate yet. Generate a website first.");
  return json(200, runGeneration(s, p, last, body.provider));
});
route("POST", "/ai/improve-section", false, ({ s, body }) => {
  const { page } = findPage(s, intId(String(body.page_id)));
  const instruction = text(body.instruction, "instruction", 1, 500) as string;
  const section = (page.content.sections as Record<string, unknown>[]).find((x) => x && x.id === body.section_id);
  if (!section) throw new HttpError(404, "Section not found");
  if (body.provider !== undefined && body.provider !== null && body.provider !== "mock") {
    throw new HttpError(503, "Only the sample generator is available in the online edition. It is not AI.");
  }
  let content = clone(section.content);
  if (/\b(short|shorter|shorten|brief|concise)\b/.test(instruction.toLowerCase())) content = shorten(content) as typeof content;
  let result;
  try {
    result = parseSection({ ...section, content });
  } catch {
    throw new HttpError(502, "The AI's rewrite did not match this section's structure, so it was discarded.");
  }
  const warnings: string[] = [];
  let original: unknown = section.content;
  try {
    original = parseSection(section).content;
  } catch {
    /* keep raw */
  }
  if (JSON.stringify(result.content) === JSON.stringify(original)) {
    warnings.push("The sample generator is not AI and can only shorten text. Use Ollama for other kinds of edits.");
  }
  return json(200, { section: result, provider: "mock", is_real_ai: false, warnings });
});

async function exportResult(s: State, id: number, format: string | null) {
  const fmt = (format ?? "html") as ExportFormat;
  if (fmt !== "html" && fmt !== "react") throw new HttpError(422, "Input should be 'html' or 'react'");
  const p = findProject(s, id);
  try {
    const r = buildExport(fmt, p.name, p.description || "", p.theme, [...p.pages].sort((a, b) => a.position - b.position));
    return { r, zip: await toZip(r) };
  } catch (e) {
    if (e instanceof ExportError) throw new HttpError(409, e.message);
    throw e;
  }
}
route("GET", "/export/(\\d+)/summary", false, async ({ s, m, query }) => {
  const { r, zip } = await exportResult(s, intId(m[1]), query.get("format"));
  return json(200, { format: r.format, archive_name: r.archiveName, size_bytes: zip.length, pages: r.pages, files: Object.keys(r.files).sort(), warnings: r.warnings });
});
route("GET", "/export/(\\d+)", false, async ({ s, m, query }) => {
  const { r, zip } = await exportResult(s, intId(m[1]), query.get("format"));
  return new Response(zip as BlobPart, {
    status: 200,
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${r.archiveName}"` },
  });
});

let queue: Promise<unknown> = Promise.resolve();

/** Handle one API call. `path` starts after "/api". Calls run one at a time. */
export function handleApi(method: string, path: string, rawBody: string | null): Promise<Response> {
  const run = async (): Promise<Response> => {
    try {
      const url = new URL(path, "http://local");
      const route = routes.find((r) => r.method === method && r.re.test(url.pathname));
      if (!route) {
        const known = routes.some((r) => r.re.test(url.pathname));
        return json(known ? 405 : 404, { detail: known ? "Method Not Allowed" : "Not Found" });
      }
      let body: Record<string, unknown> = {};
      if (rawBody) {
        try {
          const parsed = JSON.parse(rawBody);
          body = typeof parsed === "object" && parsed !== null ? parsed : {};
        } catch {
          return json(422, { detail: "Invalid JSON" });
        }
      }
      const s = await loadState();
      const res = await route.run({ s, m: url.pathname.match(route.re) as RegExpMatchArray, body, query: url.searchParams });
      const response = await res;
      if (route.write && response.status < 400) await saveState(s);
      return response;
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { detail: e.detail });
      console.error(e);
      return json(500, { detail: "Something went wrong in the browser." });
    }
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

// ----------------------------------------------------------------- backup / restore
export async function createBackup() {
  const s = await loadState();
  return {
    app: "webgenius-ai", format: 1, exported_at: now(),
    projects: s.projects.map((p) => ({
      name: p.name, business_type: p.business_type, description: p.description, theme: p.theme,
      created_at: p.created_at, updated_at: p.updated_at,
      pages: [...p.pages].sort((a, b) => a.position - b.position).map((g) => ({ title: g.title, slug: g.slug, content: g.content })),
    })),
  };
}

/** Adds the projects from a backup as NEW projects. Nothing that exists is changed or deleted. */
export async function restoreBackup(raw: unknown): Promise<{ added: number; skipped: string[] }> {
  const root = rec(raw);
  if (root.app !== "webgenius-ai" || root.format !== 1 || !Array.isArray(root.projects)) {
    throw new Error("This file is not a WebGenius AI backup.");
  }
  const s = await loadState();
  const skipped: string[] = [];
  let added = 0;
  for (const [i, item] of root.projects.entries()) {
    const label = `Project ${i + 1}`;
    try {
      const p = rec(item);
      const name = text(p.name, "name", 1, 100) as string;
      const type = businessType(p.business_type ?? "business");
      const description = text(p.description ?? "", "description", 0, 2000) as string;
      const theme = p.theme === null || p.theme === undefined ? null : { ...parseTheme(p.theme) };
      if (!Array.isArray(p.pages) || p.pages.length < 1 || p.pages.length > MAX_PAGES_PER_PROJECT) throw new Error("wrong number of pages");
      const slugs = new Set<string>();
      const pages = p.pages.map((g) => {
        const gr = rec(g);
        const title = text(gr.title, "title", 1, 120) as string;
        const slug = String(gr.slug ?? "");
        if (!/^[a-z0-9-]{1,60}$/.test(slug) || slugs.has(slug)) throw new Error("bad page slug");
        slugs.add(slug);
        return { title, slug, sections: parseSections(rec(gr.content).sections ?? [], "sections") as unknown[] };
      });
      if (s.projects.length >= MAX_PROJECTS) throw new Error(`limit of ${MAX_PROJECTS} projects reached`);
      const stamp = now();
      s.projects.push({
        id: s.nextProjectId++, name, business_type: type, description, theme, created_at: stamp, updated_at: stamp, pages: newPages(s, pages),
      });
      added += 1;
    } catch (e) {
      skipped.push(`${label}: ${e instanceof Error ? e.message : "invalid"}`);
    }
  }
  if (added) await saveState(s);
  return { added, skipped };
}

export async function deleteEverything(): Promise<void> {
  await clearAll();
}

export { isPersistent };
