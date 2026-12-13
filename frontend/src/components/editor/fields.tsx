import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { createContext, useContext, useId, type ReactNode } from "react";

import { hrefError, isHex } from "@/lib/validate";

const inputCls =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 aria-[invalid=true]:border-red-500";

export function Field({
  label, hint, error, htmlFor, children,
}: { label: string; hint?: string; error?: string | null; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-700">{label}</label>
      {children}
      {error ? <p role="alert" className="text-xs text-red-600">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

interface TextProps {
  label: string; value: string; onChange: (v: string) => void;
  maxLength?: number; placeholder?: string; hint?: string; error?: string | null; type?: string;
}

export function TextInput({ label, value, onChange, maxLength, placeholder, hint, error, type = "text" }: TextProps) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input id={id} type={type} className={inputCls} value={value} maxLength={maxLength} placeholder={placeholder}
        aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function TextArea({ label, value, onChange, maxLength, placeholder, hint, error, rows = 3 }: TextProps & { rows?: number }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <textarea id={id} rows={rows} className={inputCls} value={value} maxLength={maxLength} placeholder={placeholder}
        aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function SelectInput<T extends string>({
  label, value, onChange, options,
}: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

/** Colour picker plus a hex box. `onChange(null)` clears an optional colour. */
export function ColorInput({
  label, value, onChange, optional = false,
}: { label: string; value: string | null | undefined; onChange: (v: string | null) => void; optional?: boolean }) {
  const id = useId();
  const v = value ?? "";
  const bad = v !== "" && !isHex(v);
  return (
    <Field label={label} htmlFor={id} error={bad ? "Use a color like #1a2b3c" : null}>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} picker`} value={isHex(v) ? v : "#ffffff"}
          onChange={(e) => onChange(e.target.value)} className="h-9 w-11 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
        <input id={id} className={`${inputCls} font-mono`} value={v} placeholder={optional ? "Default" : "#6d28d9"} maxLength={7}
          aria-invalid={bad} onChange={(e) => onChange(e.target.value.trim() === "" && optional ? null : e.target.value.trim())} />
        {optional && value && (
          <button type="button" onClick={() => onChange(null)} className="shrink-0 text-xs font-medium text-slate-600 underline hover:text-slate-900">Reset</button>
        )}
      </div>
    </Field>
  );
}

// ---- links -----------------------------------------------------------------------------

export interface LinkTargets { sections: { id: string; label: string }[]; pages: { slug: string; title: string }[] }
const TargetsContext = createContext<LinkTargets>({ sections: [], pages: [] });
export const LinkTargetsProvider = TargetsContext.Provider;

/** One shared <datalist> of sensible link targets, so people pick instead of typing syntax. */
export function LinkTargetList() {
  const t = useContext(TargetsContext);
  return (
    <datalist id="wg-link-targets">
      {t.sections.map((s) => <option key={s.id} value={`#${s.id}`}>{`Go to: ${s.label}`}</option>)}
      {t.pages.map((p) => <option key={p.slug} value={`page:${p.slug}`}>{`Page: ${p.title}`}</option>)}
      <option value="https://">Another website</option>
      <option value="mailto:">Email address</option>
      <option value="tel:">Phone number</option>
    </datalist>
  );
}

export function HrefInput({ label = "Link to", value, onChange }: { label?: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const err = value ? hrefError(value) : null;
  return (
    <Field label={label} htmlFor={id} error={err} hint="Pick from the list or type https://…, mailto:…, tel:…">
      <input id={id} list="wg-link-targets" className={inputCls} value={value} maxLength={300} aria-invalid={!!err}
        onChange={(e) => onChange(e.target.value.trim())} />
    </Field>
  );
}

export interface LinkValue { label: string; href: string }

/** A button/link: text and target. Optional ones can be switched off. */
export function LinkFields({
  label, value, onChange, optional = false,
}: { label: string; value: LinkValue | null | undefined; onChange: (v: LinkValue | null) => void; optional?: boolean }) {
  const on = !!value;
  return (
    <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3">
      <legend className="px-1 text-xs font-semibold text-slate-700">{label}</legend>
      {optional && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked ? { label: "Learn more", href: "#" } : null)} />
          Show this button
        </label>
      )}
      {on && value && (
        <>
          <TextInput label="Button text" value={value.label} maxLength={60} error={value.label.trim() ? null : "Enter some text"}
            onChange={(v) => onChange({ ...value, label: v })} />
          <HrefInput value={value.href} onChange={(v) => onChange({ ...value, href: v })} />
        </>
      )}
    </fieldset>
  );
}

// ---- lists -----------------------------------------------------------------------------

export function ListEditor<T>({
  label, items, onChange, makeItem, max, itemName, render,
}: {
  label: string; items: T[]; onChange: (items: T[]) => void; makeItem: () => T; max: number; itemName: string;
  render: (item: T, set: (next: T) => void, index: number) => ReactNode;
}) {
  const swap = (i: number, j: number) => {
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-700">{label} <span className="font-normal text-slate-500">({items.length}/{max})</span></p>
      {items.length === 0 && <p className="text-xs text-slate-500">None yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">{itemName} {i + 1}</span>
            <span className="flex gap-0.5">
              <IconBtn label={`Move ${itemName} ${i + 1} up`} disabled={i === 0} onClick={() => swap(i, i - 1)}><ArrowUp className="h-4 w-4" /></IconBtn>
              <IconBtn label={`Move ${itemName} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
              <IconBtn label={`Remove ${itemName} ${i + 1}`} onClick={() => onChange(items.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></IconBtn>
            </span>
          </div>
          {render(item, (next) => onChange(items.map((x, k) => (k === i ? next : x))), i)}
        </div>
      ))}
      <button type="button" disabled={items.length >= max} onClick={() => onChange([...items, makeItem()])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
        <Plus className="h-4 w-4" aria-hidden /> Add {itemName.toLowerCase()}
      </button>
    </div>
  );
}

export function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-30">
      {children}
    </button>
  );
}
