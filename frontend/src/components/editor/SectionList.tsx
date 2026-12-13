import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from "lucide-react";

import { SECTION_LABEL } from "@/lib/sectionFactory";
import type { Section } from "@/lib/siteSpec";
import { useEditor } from "@/store/editorStore";

import { IconBtn } from "./fields";

function headline(s: Section): string {
  const c = s.content as unknown as Record<string, unknown>;
  const text = (c.heading ?? c.brand ?? "") as string;
  return typeof text === "string" ? text : "";
}

function Row({ section, index, count, problems }: { section: Section; index: number; count: number; problems: number }) {
  const { selectedId, select, duplicate, remove, move } = useEditor();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const selected = selectedId === section.id;
  const name = SECTION_LABEL[section.type];

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={`rounded-xl border bg-white ${selected ? "border-brand-500 ring-2 ring-brand-500/30" : "border-slate-200"} ${isDragging ? "shadow-lg" : ""}`}
    >
      <div className="flex items-center gap-1 p-1.5">
        <button
          type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
          aria-label={`Drag to reorder ${name}. Or focus and press space, then arrow keys.`}
          className="cursor-grab touch-none rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" onClick={() => select(section.id)} aria-pressed={selected}
          className="min-w-0 flex-1 rounded-md px-1.5 py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
          <span className="block text-sm font-semibold text-slate-900">
            {name}
            {problems > 0 && <span className="ml-2 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">needs attention</span>}
          </span>
          <span className="block truncate text-xs text-slate-500">{headline(section) || "—"}</span>
        </button>
        <div className="flex shrink-0">
          <IconBtn label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="h-4 w-4" /></IconBtn>
          <IconBtn label={`Move ${name} down`} disabled={index === count - 1} onClick={() => move(index, index + 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
          <IconBtn label={`Duplicate ${name}`} onClick={() => duplicate(section.id)}><Copy className="h-4 w-4" /></IconBtn>
          <IconBtn label={`Delete ${name}`} onClick={() => remove(section.id)}><Trash2 className="h-4 w-4" /></IconBtn>
        </div>
      </div>
    </li>
  );
}

export function SectionList({ sections, problemCounts }: { sections: Section[]; problemCounts: Record<string, number> }) {
  const move = useEditor((s) => s.move);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = sections.map((s) => s.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) move(from, to);
  };

  if (sections.length === 0) {
    return <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">This page is empty. Add a section to begin.</p>;
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2" aria-label="Sections on this page">
          {sections.map((s, i) => <Row key={s.id} section={s} index={i} count={sections.length} problems={problemCounts[s.id] ?? 0} />)}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
