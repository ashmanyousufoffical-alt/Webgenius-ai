import { useState } from "react";

import { SECTION_HELP, SECTION_LABEL } from "@/lib/sectionFactory";
import type { Section } from "@/lib/siteSpec";
import { useEditor } from "@/store/editorStore";

import { AiImprovePanel } from "./AiImprovePanel";
import { ContentForm } from "./forms";
import { StylePanel } from "./StylePanel";
import { ThemePanel } from "./ThemePanel";

const TABS = [["content", "Content"], ["style", "Style"], ["ai", "AI help"]] as const;
type Tab = (typeof TABS)[number][0];

export function PropertiesPanel({ section, problems }: { section: Section | null; problems: string[] }) {
  const edit = useEditor((s) => s.edit);
  const [tab, setTab] = useState<Tab>("content");

  if (!section) {
    return (
      <div>
        <h2 className="mb-3 text-sm font-bold text-slate-900">Whole site</h2>
        <ThemePanel />
      </div>
    );
  }

  const patch = (p: Record<string, unknown>) =>
    edit(section.id, (s) => ({ ...s, content: { ...s.content, ...p } }) as Section, `c:${Object.keys(p).join(",")}`);

  return (
    <div>
      <h2 className="text-sm font-bold text-slate-900">{SECTION_LABEL[section.type]}</h2>
      <p className="mb-3 text-xs text-slate-500">{SECTION_HELP[section.type]}</p>

      <div role="tablist" aria-label="Section settings" className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-md px-2 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${tab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
            {label}
          </button>
        ))}
      </div>

      {problems.length > 0 && (
        <ul role="alert" className="mb-4 space-y-1 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-4">
        {tab === "content" && <ContentForm section={section} patch={patch} />}
        {tab === "style" && <StylePanel section={section} />}
        {tab === "ai" && <AiImprovePanel section={section} />}
      </div>
    </div>
  );
}
