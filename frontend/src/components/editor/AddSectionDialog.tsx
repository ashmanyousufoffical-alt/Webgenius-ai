import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ADDABLE, SECTION_HELP, SECTION_LABEL } from "@/lib/sectionFactory";
import type { SectionType } from "@/lib/siteSpec";
import { useEditor } from "@/store/editorStore";

const MAX_SECTIONS = 30;

export function AddSectionButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { add, selectedId, sections } = useEditor();
  const full = sections.length >= MAX_SECTIONS;

  const pick = (type: SectionType) => {
    add(type, selectedId);
    setOpen(false);
  };

  return (
    <>
      <Button className={className} onClick={() => setOpen(true)} disabled={full} title={full ? `A page can have up to ${MAX_SECTIONS} sections` : undefined}>
        <Plus aria-hidden className="h-4 w-4" /> Add section
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a section">
        <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
          {ADDABLE.map((t) => (
            <li key={t}>
              <button type="button" onClick={() => pick(t)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-left hover:border-brand-500 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                <span className="block text-sm font-semibold text-slate-900">{SECTION_LABEL[t]}</span>
                <span className="block text-xs text-slate-500">{SECTION_HELP[t]}</span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
