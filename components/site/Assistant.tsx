"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MessageSquareText, SendHorizontal, X } from "lucide-react";
import { cn } from "@/lib/cn";

type Msg = { role: "user" | "assistant"; content: string; links?: { label: string; href: string }[]; mode?: string };
const STARTERS = ["What does a consultation include?", "How much do the plans cost?", "Do you work with manufacturers?", "Where should I start?"];

export default function Assistant({ greeting }: { greeting: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const token = useRef<string | null>(null);
  const end = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs, busy]);
  const close = () => { setOpen(false); launcher.current?.focus(); };

  async function ask(q: string) {
    const text = q.trim();
    if (!text || busy) return;
    setDraft(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: text }]);
    const fail = { role: "assistant" as const, content: "I couldn't answer just now. You can reach Swapnil directly instead.", links: [{ label: "Contact", href: "/contact" }] };
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text, token: token.current }) });
      const d = await r.json();
      if (d.token) token.current = d.token;
      setMsgs((m) => [...m, d.ok ? { role: "assistant", content: d.reply.text, links: d.reply.links, mode: d.reply.mode } : { ...fail, content: d.errors?.form ?? fail.content }]);
    } catch { setMsgs((m) => [...m, fail]); }
    setBusy(false);
  }

  return (
    <>
      <button ref={launcher} type="button" onClick={() => setOpen(true)} aria-expanded={open} className={cn("ask-launcher fixed bottom-5 right-5 z-30 flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[15px] font-semibold text-ink shadow-lg shadow-navy/15 hover:border-ink", open && "invisible")}>
        <MessageSquareText size={18} aria-hidden="true" /> <span className="max-sm:sr-only">Ask Swapnil AI</span>
      </button>
      {open && (
        <section role="dialog" aria-label="Ask Swapnil AI" onKeyDown={(e) => e.key === "Escape" && close()} className="fixed inset-x-3 bottom-3 z-50 flex max-h-[min(620px,85dvh)] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-2xl shadow-navy/25 sm:left-auto sm:right-5 sm:w-[390px]">
          <header className="on-dark flex items-start justify-between gap-3 px-4 py-3.5">
            <div><h2 className="text-[16px] tracking-normal">Ask Swapnil AI</h2><p className="text-[13.5px]">An AI assistant, not Swapnil. It can make mistakes.</p></div>
            <button type="button" onClick={close} aria-label="Close assistant" className="-mr-1 grid size-9 place-items-center rounded-md hover:bg-surface"><X size={18} /></button>
          </header>
          <div className="flex-1 overflow-y-auto px-4 py-4" role="log" aria-live="polite">
            <p className="text-[15px]">{greeting}</p>
            {!msgs.length && <ul className="mt-4 flex flex-col items-start gap-2">{STARTERS.map((s) => <li key={s}><button type="button" onClick={() => ask(s)} className="rounded-md border border-line px-3 py-2 text-left text-[14.5px] text-ink hover:border-ink">{s}</button></li>)}</ul>}
            {msgs.map((m, i) => (
              <div key={i} className={cn("mt-4 text-[15px]", m.role === "user" && "ml-10")}>
                <p className={cn("whitespace-pre-line", m.role === "user" && "rounded-lg bg-accent-soft px-3 py-2 text-ink")}><span className="sr-only">{m.role === "user" ? "You: " : "Assistant: "}</span>{m.content}</p>
                {!!m.links?.length && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{m.links.map((l) => <Link key={l.href} href={l.href} className="tlink text-[14.5px]">{l.label}</Link>)}</p>}
              </div>
            ))}
            {busy && <p className="mt-4 text-[14.5px] text-ink-soft">Looking that up…</p>}
            <div ref={end} />
          </div>
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void ask(draft); }}>
            <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500} className="field" placeholder="Type a question" aria-label="Your question" />
            <button className="btn btn-primary px-3.5!" disabled={busy || !draft.trim()} aria-label="Send"><SendHorizontal size={18} /></button>
          </form>
          <p className="px-4 pb-3 text-[13px] text-ink-soft">Please don&rsquo;t share passwords or private data. Chats are kept for 90 days to improve answers.</p>
        </section>
      )}
    </>
  );
}
