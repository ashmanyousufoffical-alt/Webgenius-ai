import { create } from "zustand";

import { api, ApiError, type User } from "@/lib/api";
import { IS_STATIC } from "@/static/mode";
import { useProjectsStore } from "@/store/projectsStore";

/** "unknown" = haven't asked the server yet (avoids flashing the login page on reload). */
type AuthStatus = "unknown" | "authenticated" | "anonymous";

interface AuthState {
  status: AuthStatus;
  user: User | null;
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  // Online edition: there are no accounts, so the browser's single local "user" is always signed in.
  status: IS_STATIC ? "authenticated" : "unknown",
  user: IS_STATIC ? { id: 1, name: "You", email: "", created_at: "2026-01-01T00:00:00Z" } : null,
  init: async () => {
    try {
      set({ user: await api.auth.me(), status: "authenticated" });
    } catch (e) {
      // 401 simply means "not logged in"; any other failure is treated the same for routing.
      if (!(e instanceof ApiError)) console.error(e);
      set({ user: null, status: "anonymous" });
    }
  },
  login: async (email, password) => {
    const user = await api.auth.login({ email, password });
    set({ user, status: "authenticated" });
  },
  register: async (name, email, password) => {
    const user = await api.auth.register({ name, email, password });
    set({ user, status: "authenticated" });
  },
  logout: async () => {
    try {
      await api.auth.logout();
    } finally {
      // Never leave one user's projects in memory for the next person on this browser.
      useProjectsStore.getState().reset();
      set({ user: null, status: "anonymous" });
    }
  },
  setUser: (user) => set({ user }),
}));
