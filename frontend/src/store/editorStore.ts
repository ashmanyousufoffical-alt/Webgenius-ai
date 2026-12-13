import { create } from "zustand";

import { api, ApiError } from "@/lib/api";
import { cloneSection, createSection } from "@/lib/sectionFactory";
import type { Section, SectionType, Theme } from "@/lib/siteSpec";

interface Snapshot {
  sections: Section[];
  theme: Theme;
}

const HISTORY_LIMIT = 100;
/** Edits to the same field within this window count as one undo step. */
const COALESCE_MS = 1000;

interface EditorState extends Snapshot {
  projectId: number | null;
  pageId: number | null;
  selectedId: string | null;
  past: Snapshot[];
  future: Snapshot[];
  lastKey: string | null;
  lastAt: number;
  savedSections: string;
  savedTheme: string;
  saving: boolean;
  saveError: string | null;
  justSaved: boolean;

  load: (d: { projectId: number; pageId: number; sections: Section[]; theme: Theme }) => void;
  reset: () => void;
  select: (id: string | null) => void;
  edit: (id: string, fn: (s: Section) => Section, key?: string) => void;
  setTheme: (patch: Partial<Theme>, key?: string) => void;
  add: (type: SectionType, afterId?: string | null) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  move: (from: number, to: number) => void;
  replace: (id: string, section: Section) => void;
  undo: () => void;
  redo: () => void;
  save: () => Promise<boolean>;
}

const initial = {
  projectId: null, pageId: null, sections: [] as Section[],
  theme: { primary: "#6d28d9", background: "#ffffff", text: "#1e293b", font: "sans" } as Theme,
  selectedId: null, past: [] as Snapshot[], future: [] as Snapshot[], lastKey: null, lastAt: 0,
  savedSections: "[]", savedTheme: "{}", saving: false, saveError: null, justSaved: false,
};

export const useEditor = create<EditorState>((set, get) => {
  /** Apply a change and record it for undo. `key` merges rapid edits to one field into one step. */
  const commit = (next: Partial<Snapshot>, key?: string) => {
    const s = get();
    const now = Date.now();
    const merge = !!key && key === s.lastKey && now - s.lastAt < COALESCE_MS && s.past.length > 0;
    const past = merge ? s.past : [...s.past, { sections: s.sections, theme: s.theme }].slice(-HISTORY_LIMIT);
    const sections = next.sections ?? s.sections;
    set({
      ...next, past, future: [], lastKey: key ?? null, lastAt: now, justSaved: false,
      selectedId: s.selectedId && sections.some((x) => x.id === s.selectedId) ? s.selectedId : null,
    });
  };
  const ids = () => new Set(get().sections.map((x) => x.id));

  return {
    ...initial,

    load: ({ projectId, pageId, sections, theme }) =>
      set({
        ...initial, projectId, pageId, sections, theme,
        savedSections: JSON.stringify(sections), savedTheme: JSON.stringify(theme),
      }),
    reset: () => set({ ...initial }),
    select: (id) => set({ selectedId: id }),

    edit: (id, fn, key) =>
      commit({ sections: get().sections.map((s) => (s.id === id ? fn(s) : s)) }, key && `${id}:${key}`),

    setTheme: (patch, key) => commit({ theme: { ...get().theme, ...patch } }, key && `theme:${key}`),

    add: (type, afterId) => {
      const { sections } = get();
      const section = createSection(type, ids());
      // The menu bar always goes first and the footer last; others follow the chosen section (or the end).
      let at = sections.length;
      if (type === "navbar") at = 0;
      else if (afterId) at = sections.findIndex((s) => s.id === afterId) + 1 || sections.length;
      else if (sections.at(-1)?.type === "footer") at = sections.length - 1;
      if (type === "footer") at = sections.length;
      const next = [...sections.slice(0, at), section, ...sections.slice(at)];
      commit({ sections: next });
      set({ selectedId: section.id });
    },

    duplicate: (id) => {
      const { sections } = get();
      const i = sections.findIndex((s) => s.id === id);
      if (i < 0) return;
      const copy = cloneSection(sections[i], ids());
      commit({ sections: [...sections.slice(0, i + 1), copy, ...sections.slice(i + 1)] });
      set({ selectedId: copy.id });
    },

    remove: (id) => {
      const { sections, selectedId } = get();
      const i = sections.findIndex((s) => s.id === id);
      if (i < 0) return;
      const next = sections.filter((s) => s.id !== id);
      commit({ sections: next });
      if (selectedId === id) set({ selectedId: next[Math.min(i, next.length - 1)]?.id ?? null });
    },

    move: (from, to) => {
      const { sections } = get();
      if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length) return;
      const next = [...sections];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      commit({ sections: next });
    },

    replace: (id, section) => commit({ sections: get().sections.map((s) => (s.id === id ? { ...section, id } : s)) }),

    undo: () => {
      const { past, future, sections, theme, selectedId } = get();
      const prev = past.at(-1);
      if (!prev) return;
      set({
        sections: prev.sections, theme: prev.theme, past: past.slice(0, -1),
        future: [{ sections, theme }, ...future], lastKey: null, justSaved: false,
        selectedId: prev.sections.some((s) => s.id === selectedId) ? selectedId : null,
      });
    },

    redo: () => {
      const { past, future, sections, theme, selectedId } = get();
      const next = future[0];
      if (!next) return;
      set({
        sections: next.sections, theme: next.theme, past: [...past, { sections, theme }],
        future: future.slice(1), lastKey: null, justSaved: false,
        selectedId: next.sections.some((s) => s.id === selectedId) ? selectedId : null,
      });
    },

    save: async () => {
      const s = get();
      if (s.projectId === null || s.pageId === null || s.saving) return false;
      const secJson = JSON.stringify(s.sections);
      const themeJson = JSON.stringify(s.theme);
      set({ saving: true, saveError: null });
      try {
        // Theme first: if the page is refused afterwards, nothing is half-lost.
        if (themeJson !== s.savedTheme) {
          await api.projects.update(s.projectId, { theme: { ...s.theme } });
          set({ savedTheme: themeJson });
        }
        if (secJson !== s.savedSections) {
          await api.pages.save(s.pageId, s.sections);
          set({ savedSections: secJson });
        }
        set({ saving: false, justSaved: true });
        return true;
      } catch (e) {
        set({
          saving: false,
          saveError: e instanceof ApiError || e instanceof Error ? e.message : "Could not save",
        });
        return false;
      }
    },
  };
});

export const selectDirty = (s: EditorState) =>
  JSON.stringify(s.sections) !== s.savedSections || JSON.stringify(s.theme) !== s.savedTheme;
