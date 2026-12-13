import { create } from "zustand";

import { api, type HealthResponse } from "@/lib/api";

type Status = "idle" | "loading" | "ready" | "error";

interface SystemState {
  status: Status;
  health: HealthResponse | null;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useSystemStore = create<SystemState>((set) => ({
  status: "idle",
  health: null,
  error: null,
  refresh: async () => {
    set({ status: "loading", error: null });
    try {
      const health = await api.health();
      set({ status: "ready", health });
    } catch (e) {
      set({ status: "error", error: e instanceof Error ? e.message : "Unknown error" });
    }
  },
}));
