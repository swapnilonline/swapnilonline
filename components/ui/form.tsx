"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import type { Option } from "@/lib/options";

type Base = { label: string; name: string; error?: string; hint?: string; optional?: boolean; className?: string };

/** Label, control, hint and error wired together for assistive technology. */
export function FieldShell({ label, error, hint, optional, className, children, id }: Omit<Base, "name"> & { id: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[15px] font-semibold text-ink">
        {label} {optional && <span className="font-normal text-ink-soft">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-[14px] text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-[14px] font-medium text-danger">{error}</p>}
    </div>
  );
}
const aria = (id: string, error?: string, hint?: string) => ({ id, "aria-invalid": !!error || undefined, "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined });

export function TextField({ label, error, hint, optional, className, ...p }: Base & Omit<React.ComponentProps<"input">, "name">) {
  const id = useId();
  return <FieldShell {...{ label, error, hint, optional, className, id }}><input className="field" required={!optional} {...p} {...aria(id, error, hint)} /></FieldShell>;
}
export function TextArea({ label, error, hint, optional, className, ...p }: Base & Omit<React.ComponentProps<"textarea">, "name">) {
  const id = useId();
  return <FieldShell {...{ label, error, hint, optional, className, id }}><textarea className="field" rows={4} required={!optional} {...p} {...aria(id, error, hint)} /></FieldShell>;
}
export function SelectField({ label, error, hint, optional, className, options, placeholder = "Choose one", ...p }: Base & { options: Option[]; placeholder?: string } & Omit<React.ComponentProps<"select">, "name">) {
  const id = useId();
  return (
    <FieldShell {...{ label, error, hint, optional, className, id }}>
      <select className="field" required={!optional} {...p} {...aria(id, error, hint)} {...(p.value === undefined && p.defaultValue === undefined ? { defaultValue: "" } : {})}>
        <option value="" disabled={!optional}>{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldShell>
  );
}
export function CheckField({ children, error, className, ...p }: { name: string; error?: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug text-body">
        <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" {...p} {...aria(id, error)} />
        <span>{children}</span>
      </label>
      {error && <p id={`${id}-error`} className="mt-1 text-[14px] font-medium text-danger">{error}</p>}
    </div>
  );
}
/** Invisible to people, tempting to bots. */
export function Honeypot() {
  return <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Leave this empty<input name="company_fax" tabIndex={-1} autoComplete="off" /></label></div>;
}
