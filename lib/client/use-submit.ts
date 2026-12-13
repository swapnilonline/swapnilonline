"use client";

import { useRef, useState } from "react";
import { touches } from "./track";

export type Errors = Record<string, string>;
export const formValues = (f: HTMLFormElement): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const el of Array.from(f.elements) as HTMLInputElement[]) {
    if (!el.name || el.disabled) continue;
    if (el.type === "checkbox") { if (el.dataset.group !== undefined) { const a = (out[el.name] ??= []) as string[]; if (el.checked) a.push(el.value); } else out[el.name] = el.checked; }
    else if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
    else if (el.value !== "") out[el.name] = el.value;
  }
  return out;
};

/** Posts JSON, shows field errors next to their fields and moves focus to the first one. */
export function useSubmit<T>(url: string, onDone: (data: T) => void) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const busy = useRef(false);

  async function send(body: Record<string, unknown>, form?: HTMLFormElement | null) {
    if (busy.current) return;
    busy.current = true; setErrors({}); setState("sending");
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, ...touches() }) });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.ok) { setState("done"); onDone(d as T); return; }
      const e: Errors = d?.errors ?? { form: "Something went wrong on our side. Please try again, or write to contact@swapnilonline.com." };
      setErrors(e); setState("idle");
      requestAnimationFrame(() => (form?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form?.querySelector<HTMLElement>('[role="alert"]'))?.focus());
    } catch {
      setErrors({ form: "You seem to be offline. Your answers are still here, so please try again." }); setState("idle");
    } finally { busy.current = false; }
  }
  return { send, state, errors, setErrors, sending: state === "sending" };
}
