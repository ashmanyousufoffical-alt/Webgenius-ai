import { create } from "zustand";

import { api, type Project, type ProjectInput } from "@/lib/api";

type Status = "idle" | "loading" | "ready" | "error";

interface ProjectsState {
  status: Status;
  projects: Project[];
  error: string | null;
  load: () => Promise<void>;
  create: (data: ProjectInput) => Promise<Project>;
  duplicate: (id: number) => Promise<Project>;
  remove: (id: number) => Promise<void>;
  upsert: (project: Project) => void;
  reset: () => void;
}

const byNewest = (a: Project, b: Project) => (a.updated_at < b.updated_at ? 1 : -1);

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  status: "idle",
  projects: [],
  error: null,
  load: async () => {
    set({ status: "loading", error: null });
    try {
      set({ projects: await api.projects.list(), status: "ready" });
    } catch (e) {
      set({ status: "error", error: e instanceof Error ? e.message : "Could not load projects" });
    }
  },
  create: async (data) => {
    const project = await api.projects.create(data);
    set({ projects: [project, ...get().projects] });
    return project;
  },
  duplicate: async (id) => {
    const copy = await api.projects.duplicate(id);
    set({ projects: [copy, ...get().projects] });
    return copy;
  },
  remove: async (id) => {
    await api.projects.remove(id);
    set({ projects: get().projects.filter((p) => p.id !== id) });
  },
  upsert: (project) =>
    set({ projects: [project, ...get().projects.filter((p) => p.id !== project.id)].sort(byNewest) }),
  reset: () => set({ status: "idle", projects: [], error: null }),
}));
