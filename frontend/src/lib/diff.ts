export interface Change { path: string; before: string; after: string }

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "(empty)" : String(v));

/** Human-readable list of the text values that differ between two section contents. */
export function changedLeaves(before: unknown, after: unknown, path = ""): Change[] {
  if (Array.isArray(before) || Array.isArray(after)) {
    const a = Array.isArray(before) ? before : [];
    const b = Array.isArray(after) ? after : [];
    const out: Change[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      out.push(...changedLeaves(a[i], b[i], `${path} ${i + 1}`.trim()));
    }
    return out;
  }
  if (typeof before === "object" && before !== null && typeof after === "object" && after !== null) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((k) =>
      changedLeaves((before as Record<string, unknown>)[k], (after as Record<string, unknown>)[k], path ? `${path} › ${k}` : k),
    );
  }
  return before === after ? [] : [{ path: path.replace(/_/g, " "), before: show(before), after: show(after) }];
}
