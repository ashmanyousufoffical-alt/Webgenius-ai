import { useEditor } from "@/store/editorStore";

import { ColorInput, SelectInput } from "./fields";

/** Site-wide colors and font. Shown when no section is selected. */
export function ThemePanel() {
  const { theme, setTheme } = useEditor();
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Click any section on the page, or in the list, to edit it. These settings apply to the whole site.</p>
      <ColorInput label="Main color" value={theme.primary} onChange={(v) => v && setTheme({ primary: v }, "primary")} />
      <ColorInput label="Page background" value={theme.background} onChange={(v) => v && setTheme({ background: v }, "bg")} />
      <ColorInput label="Text color" value={theme.text} onChange={(v) => v && setTheme({ text: v }, "text")} />
      <SelectInput label="Font style" value={theme.font} onChange={(font) => setTheme({ font })}
        options={[{ value: "sans", label: "Clean (sans-serif)" }, { value: "serif", label: "Classic (serif)" }, { value: "rounded", label: "Friendly (rounded)" }, { value: "mono", label: "Tech (monospace)" }]} />
    </div>
  );
}
