"use client";
/* eslint-disable @next/next/no-img-element -- small previews of uploaded pictures, already reduced in size */
import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
type M = { id: string; filename: string; alt: string };
export function MediaPicker({ name, label, items, value, many }: { name: string; label: string; items: M[]; value: string[]; many?: boolean }) {
  const [sel, setSel] = useState(value), toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : many ? [...s, id] : [id]));
  return <fieldset className="min-w-0"><legend className="text-[15px] font-semibold text-ink">{label}</legend><input type="hidden" name={name} value={sel.join("\n")} />{items.length === 0 ? <p className="mt-1 text-[15px]">No public pictures yet. <Link className="tlink" href="/admin/media">Add some to the media library</Link>.</p> : <div className="mt-2 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">{items.map((m) => <button key={m.id} type="button" aria-pressed={sel.includes(m.id)} aria-label={m.alt || m.filename} onClick={() => toggle(m.id)} className={cn("aspect-square cursor-pointer overflow-hidden rounded-md border-2 bg-surface-2", sel.includes(m.id) ? "border-accent" : "border-transparent")}><img src={`/media/${m.id}`} alt="" loading="lazy" className="size-full object-cover" /></button>)}</div>}</fieldset>;
}
