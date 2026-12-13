"use client";
import { useState, useTransition } from "react";
import { previewMarkdown } from "@/app/(admin)/admin/content/preview";
import { Button } from "@/components/ui/button";
import { Area } from "./forms";
/** A text area with a preview made by the same renderer the public page uses. */
export function MarkdownField({ name, label, hint, rows, defaultValue, className }: { name: string; label: string; hint?: string; rows: number; defaultValue: string; className?: string; optional?: boolean }) {
  const [html, setHtml] = useState<string | null>(null), [busy, start] = useTransition();
  return <div className={className}><div className={html === null ? "" : "hidden"}><Area name={name} label={label} hint={hint} rows={rows} defaultValue={defaultValue} /></div>{html !== null && <div className="rounded-md border border-line p-5"><p className="mb-3 text-[14px] font-semibold text-ink-soft">Preview</p><div className="prose" dangerouslySetInnerHTML={{ __html: html }} /></div>}<Button type="button" variant="outline" size="sm" className="mt-2" disabled={busy} onClick={() => (html !== null ? setHtml(null) : start(async () => setHtml(await previewMarkdown(document.querySelector<HTMLTextAreaElement>(`textarea[name="${name}"]`)!.value))))}>{html !== null ? "Back to editing" : busy ? "Preparing…" : "Preview"}</Button></div>;
}
