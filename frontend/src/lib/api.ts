export interface HealthResponse {
  status: "ok" | "degraded";
  environment: string;
  database: "ok" | "error";
  ai_provider: "mock" | "ollama";
}

export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export const BUSINESS_TYPES = [
  { value: "business", label: "Business" },
  { value: "bakery", label: "Bakery" },
  { value: "restaurant", label: "Restaurant" },
  { value: "portfolio", label: "Portfolio" },
  { value: "agency", label: "Agency" },
  { value: "ecommerce", label: "E-commerce storefront" },
  { value: "education", label: "Education" },
  { value: "blog", label: "Blog" },
  { value: "personal", label: "Personal website" },
  { value: "other", label: "Other" },
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number]["value"];

export interface PageSummary {
  id: number;
  title: string;
  slug: string;
  position: number;
}

export interface Project {
  id: number;
  name: string;
  business_type: BusinessType;
  description: string;
  theme: Record<string, string> | null;
  created_at: string;
  updated_at: string;
  pages: PageSummary[];
}

export interface ProjectInput {
  name: string;
  business_type: BusinessType;
  description: string;
}

export type ProviderName = "mock" | "ollama";

export interface ProviderStatus {
  name: ProviderName;
  label: string;
  is_real_ai: boolean;
  state: "ready" | "unavailable" | "model_missing";
  message: string;
  model: string | null;
}

export interface AIStatus {
  default_provider: ProviderName;
  providers: ProviderStatus[];
}

export type DesignStyle = "modern" | "minimal" | "elegant" | "playful" | "bold" | "professional";

export interface GenerationInput {
  business_name: string;
  business_type: BusinessType;
  description: string;
  colors: string;
  style: DesignStyle;
  pages: string[];
  sections: string[];
  instructions: string;
}

export interface GenerationResult {
  generation_id: number;
  provider: ProviderName;
  model: string | null;
  is_real_ai: boolean;
  warnings: string[];
  project: Project;
}

export interface PageContent {
  id: number;
  project_id: number;
  title: string;
  slug: string;
  position: number;
  content: { sections?: { id: string; type: string; content: Record<string, unknown> }[] };
  updated_at: string;
}

export interface ImproveSectionResult {
  section: Record<string, unknown>;
  provider: ProviderName;
  is_real_ai: boolean;
  warnings: string[];
}

export interface SiteTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  business_type: BusinessType;
  tags: string[];
  notes: string[];
  theme: Record<string, string>;
  pages: { title: string; slug: string; sections: unknown[] }[];
}

export type ExportFormat = "html" | "react";
export interface ExportSummary {
  format: ExportFormat;
  archive_name: string;
  size_bytes: number;
  pages: { title: string; slug: string; file: string }[];
  files: string[];
  warnings: string[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** FastAPI returns `detail` as a string, or a list of validation problems for 422s. */
function messageFromDetail(detail: unknown, status: number): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    if (first?.msg) return first.msg.replace(/^Value error, /, "");
  }
  return `Request failed (${status})`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      credentials: "include",
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  if (!res.ok) {
    let detail: unknown;
    try {
      detail = (await res.json()).detail;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(messageFromDetail(detail, res.status), res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
const put = <T>(path: string, body: unknown) =>
  request<T>(path, { method: "PUT", body: JSON.stringify(body) });

export const api = {
  health: () => request<HealthResponse>("/health"),
  auth: {
    register: (data: { name: string; email: string; password: string }) =>
      post<User>("/auth/register", data),
    login: (data: { email: string; password: string }) => post<User>("/auth/login", data),
    logout: () => post<void>("/auth/logout"),
    me: () => request<User>("/auth/me"),
  },
  account: {
    updateName: (name: string) => put<User>("/account", { name }),
    changePassword: (current_password: string, new_password: string) =>
      post<void>("/account/password", { current_password, new_password }),
  },
  pages: {
    get: (id: number) => request<PageContent>(`/pages/${id}`),
    save: (id: number, sections: unknown[]) => put<PageContent>(`/pages/${id}`, { content: { sections } }),
  },
  templates: {
    list: () => request<SiteTemplate[]>("/templates"),
    get: (id: string) => request<SiteTemplate>(`/templates/${encodeURIComponent(id)}`),
    use: (id: string, data: { name?: string; description?: string }) =>
      post<Project>(`/templates/${encodeURIComponent(id)}/use`, data),
    apply: (id: string, project_id: number, replace_existing: boolean) =>
      post<Project>(`/templates/${encodeURIComponent(id)}/apply`, { project_id, replace_existing }),
  },
  exportSummary: (projectId: number, format: ExportFormat) =>
    request<ExportSummary>(`/export/${projectId}/summary?format=${format}`),
  exportUrl: (projectId: number, format: ExportFormat) => `/api/export/${projectId}?format=${format}`,
  /** Fetches the ZIP and saves it through the browser. Works with the server and in-browser editions. */
  exportDownload: async (projectId: number, format: ExportFormat, fileName: string): Promise<void> => {
    let res: Response;
    try {
      res = await fetch(`/api/export/${projectId}?format=${format}`, { credentials: "include" });
    } catch {
      throw new ApiError("Cannot reach the server. Is the backend running?", 0);
    }
    if (!res.ok) {
      let detail: unknown;
      try {
        detail = (await res.json()).detail;
      } catch {
        /* non-JSON error body */
      }
      throw new ApiError(messageFromDetail(detail, res.status), res.status);
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  ai: {
    status: () => request<AIStatus>("/ai/status"),
    generate: (data: GenerationInput & { project_id: number; provider: ProviderName; replace_existing: boolean }) =>
      post<GenerationResult>("/ai/generate", data),
    regenerate: (project_id: number, provider: ProviderName) =>
      post<GenerationResult>("/ai/regenerate", { project_id, provider }),
    improveSection: (data: { page_id: number; section_id: string; instruction: string; provider: ProviderName }) =>
      post<ImproveSectionResult>("/ai/improve-section", data),
  },
  projects: {
    list: () => request<Project[]>("/projects"),
    get: (id: number) => request<Project>(`/projects/${id}`),
    create: (data: ProjectInput) => post<Project>("/projects", data),
    update: (id: number, data: Partial<ProjectInput> & { theme?: Record<string, string> }) => put<Project>(`/projects/${id}`, data),
    duplicate: (id: number) => post<Project>(`/projects/${id}/duplicate`),
    remove: (id: number) => request<void>(`/projects/${id}`, { method: "DELETE" }),
  },
};
