import type { Section, Variant } from "@/lib/siteSpec";
import { useEditor } from "@/store/editorStore";

import { ColorInput, SelectInput } from "./fields";

export function StylePanel({ section }: { section: Section }) {
  const edit = useEditor((s) => s.edit);
  const setStyle = (patch: Partial<Section["style"]>, key: string) =>
    edit(section.id, (s) => ({ ...s, style: { ...s.style, ...patch } }) as Section, key);

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-xs font-semibold text-slate-700">Layout</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["a", "b", "c"] as Variant[]).map((v) => (
            <label key={v} className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium ${section.variant === v ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>
              <input type="radio" name="variant" className="sr-only" checked={section.variant === v}
                onChange={() => edit(section.id, (s) => ({ ...s, variant: v }) as Section)} />
              Style {v.toUpperCase()}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-500">Three different arrangements of the same content.</p>
      </fieldset>
      <SelectInput label="Space above and below" value={section.style.padding_y} onChange={(v) => setStyle({ padding_y: v }, "pad")}
        options={[{ value: "sm", label: "Compact" }, { value: "md", label: "Normal" }, { value: "lg", label: "Roomy" }]} />
      <SelectInput label="Text alignment" value={section.style.align} onChange={(v) => setStyle({ align: v }, "align")}
        options={[{ value: "left", label: "Left" }, { value: "center", label: "Centered" }]} />
      <ColorInput label="Background color" optional value={section.style.background_color} onChange={(v) => setStyle({ background_color: v }, "bg")} />
      <ColorInput label="Text color" optional value={section.style.text_color} onChange={(v) => setStyle({ text_color: v }, "fg")} />
    </div>
  );
}
