"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import { Button, type buttonVariants } from "@/components/ui/button";
import { CheckField, SelectField, TextArea, TextField } from "@/components/ui/form";
import type { ActionState } from "@/server/admin/action";

type Action = (prev: ActionState, f: FormData) => Promise<ActionState>;
const Ctx = createContext<{ errors: Record<string, string>; pending: boolean }>({ errors: {}, pending: false });

/** Runs a server action without clearing what was typed. Pass `clear` for "add" forms, which empty after success. */
export function ActionForm({ action, clear, className, children, quiet }: { action: Action; clear?: boolean; className?: string; children: React.ReactNode; quiet?: boolean }) {
  const [state, dispatch, pending] = useActionState(action, null), ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && clear) ref.current?.reset(); }, [state, clear]);
  return (
    <Ctx value={{ errors: state?.errors ?? {}, pending }}>
      <form ref={ref} noValidate className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => dispatch(f)); }}>
        {children}
        {state && !(quiet && state.ok) && <p key={state.at} role={state.ok ? "status" : "alert"} className={cn("mt-3 text-[15px] font-medium", state.ok ? "text-teal" : "text-danger")}>{state.message}</p>}
      </form>
    </Ctx>
  );
}

/** With `confirm`, the first press asks and the second one acts. */
export function Submit({ children, confirm, variant, size, name, value, className }: { children: React.ReactNode; confirm?: string; name?: string; value?: string; className?: string } & VariantProps<typeof buttonVariants>) {
  const { pending } = useContext(Ctx), [ask, setAsk] = useState(false);
  if (confirm && !ask) return <Button type="button" variant={variant} size={size} className={className} onClick={() => setAsk(true)}>{children}</Button>;
  if (confirm) return <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={confirm}><span className="text-[15px] text-ink">{confirm}</span><Button type="submit" variant={variant === "danger" ? "danger" : "primary"} size={size} name={name} value={value} disabled={pending} autoFocus onClick={() => setTimeout(() => setAsk(false), 0)}>Yes</Button><Button type="button" variant="ghost" size={size} onClick={() => setAsk(false)}>No</Button></span>;
  return <Button type="submit" variant={variant} size={size} name={name} value={value} disabled={pending} className={className}>{pending ? "Saving…" : children}</Button>;
}
const useError = (name: string) => useContext(Ctx).errors[name];
export const Field = (p: React.ComponentProps<typeof TextField>) => <TextField {...p} error={useError(p.name)} />;
export const Area = (p: React.ComponentProps<typeof TextArea>) => <TextArea {...p} error={useError(p.name)} />;
export const Select = (p: React.ComponentProps<typeof SelectField>) => <SelectField {...p} error={useError(p.name)} />;
export const Check = (p: React.ComponentProps<typeof CheckField>) => <CheckField {...p} error={useError(p.name)} />;

export type Column = { key: string; label: string; type?: "text" | "area" | "number" | "check" | "select"; options?: { value: string; label: string }[]; width?: string };
type Row = Record<string, string | number | boolean>;
/** Edits a list of records inside a form and submits it as one JSON field. */
export function Rows({ name, label, columns, value, blank, add = "Add", hint }: { name: string; label: string; columns: Column[]; value: Row[]; blank?: Row; add?: string; hint?: string }) {
  const next = useRef(value.length), [rows, setRows] = useState(() => value.map((v, i) => ({ id: i, v })));
  const error = useError(name), empty = blank ?? Object.fromEntries(columns.map((c) => [c.key, c.type === "number" ? 0 : c.type === "check" ? false : c.type === "select" ? c.options![0].value : ""]));
  const set = (id: number, k: string, x: Row[string]) => setRows((r) => r.map((o) => (o.id === id ? { ...o, v: { ...o.v, [k]: x } } : o)));
  return (
    <fieldset className="min-w-0"><legend className="text-[15px] font-semibold text-ink">{label}</legend>{hint && <p className="text-[14px] text-ink-soft">{hint}</p>}
      <input type="hidden" name={name} value={JSON.stringify(rows.map((r) => r.v))} />
      <div className="mt-2 flex flex-col gap-3">{rows.map(({ id, v }, n) => (
        <div key={id} className="flex items-start gap-2 rounded-md border border-line bg-surface p-3">
          <div className="grid min-w-0 flex-1 gap-2 sm:flex sm:flex-wrap">{columns.map((c) => { const l = `${c.label}, row ${n + 1}`, w = { style: { flex: c.width ?? "1 1 180px" } }; return (
            <label key={c.key} {...w} className="flex min-w-0 flex-col gap-1 text-[13.5px] text-ink-soft">{c.label}
              {c.type === "area" ? <textarea aria-label={l} className="field text-[15px]!" rows={2} value={String(v[c.key] ?? "")} onChange={(e) => set(id, c.key, e.target.value)} />
                : c.type === "check" ? <input aria-label={l} type="checkbox" className="mt-2 size-5 accent-[var(--accent)]" checked={!!v[c.key]} onChange={(e) => set(id, c.key, e.target.checked)} />
                : c.type === "select" ? <select aria-label={l} className="field text-[15px]!" value={String(v[c.key])} onChange={(e) => set(id, c.key, e.target.value)}>{c.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : <input aria-label={l} className="field text-[15px]!" inputMode={c.type === "number" ? "decimal" : undefined} value={String(v[c.key] ?? "")} onChange={(e) => set(id, c.key, c.type === "number" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value)} />}
            </label>); })}</div>
          <button type="button" className="mt-5 grid size-10 shrink-0 cursor-pointer place-items-center rounded-md text-ink-soft hover:bg-surface-2 hover:text-danger" aria-label={`Remove row ${n + 1}`} onClick={() => setRows(rows.filter((r) => r.id !== id))}><Trash2 size={17} /></button>
        </div>))}
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setRows([...rows, { id: next.current++, v: { ...empty } }])}><Plus /> {add}</Button>
        {error && <p className="text-[14px] font-medium text-danger">{error}</p>}</div></fieldset>
  );
}
/** One item per line. */
export const Lines = ({ value, ...p }: { name: string; label: string; value: string[]; hint?: string; rows?: number }) => <Area {...p} optional defaultValue={value.join("\n")} rows={p.rows ?? Math.max(3, value.length + 1)} hint={p.hint ?? "One per line"} />;
