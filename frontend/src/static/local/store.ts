/**
 * Browser storage for the static edition: one JSON document in IndexedDB.
 * If IndexedDB is unavailable (private window, blocked storage) the data lives in memory only
 * and `persistent` is false so the UI can warn the person.
 */

export interface StoredPage {
  id: number;
  title: string;
  slug: string;
  position: number;
  content: { sections: unknown[] };
  updated_at: string;
}
export interface StoredProject {
  id: number;
  name: string;
  business_type: string;
  description: string;
  theme: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  pages: StoredPage[];
}
export interface State {
  version: 1;
  nextProjectId: number;
  nextPageId: number;
  nextGenerationId: number;
  projects: StoredProject[];
  /** Last successful generator request per project id (used by "regenerate"). */
  lastGeneration: Record<string, unknown>;
}

export const emptyState = (): State => ({
  version: 1, nextProjectId: 1, nextPageId: 1, nextGenerationId: 1, projects: [], lastGeneration: {},
});

const DB = "webgenius-ai";
const STORE = "kv";
const KEY = "state";

let memory: State | null = null;
export let persistent = true;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no indexedDB"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const r = run(t.objectStore(STORE));
        t.oncomplete = () => {
          db.close();
          resolve(r.result);
        };
        t.onerror = () => {
          db.close();
          reject(t.error);
        };
        t.onabort = () => {
          db.close();
          reject(t.error);
        };
      }),
  );
}

/** Always reads the stored copy so two open tabs do not overwrite each other's work. */
export async function loadState(): Promise<State> {
  if (persistent) {
    try {
      const raw = (await tx("readonly", (s) => s.get(KEY))) as State | undefined;
      if (raw && raw.version === 1) {
        memory = raw;
        return structuredClone(raw);
      }
      if (!memory) memory = emptyState();
      return structuredClone(memory);
    } catch {
      persistent = false;
    }
  }
  if (!memory) memory = emptyState();
  return structuredClone(memory);
}

export async function saveState(state: State): Promise<void> {
  memory = structuredClone(state);
  if (!persistent) return;
  try {
    await tx("readwrite", (s) => s.put(state, KEY));
  } catch {
    persistent = false;
  }
}

export const isPersistent = () => persistent;

export async function clearAll(): Promise<void> {
  memory = emptyState();
  if (persistent) {
    try {
      await tx("readwrite", (s) => s.delete(KEY));
    } catch {
      persistent = false;
    }
  }
}

/** Ask the browser not to evict our data under storage pressure (best effort). */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
