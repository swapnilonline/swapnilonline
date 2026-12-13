"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DEFINITIONS, questionsOf, type Answers, type AssessmentKind, type Result } from "@/lib/assessment";
import { cn } from "@/lib/cn";
import { track } from "@/lib/client/track";
import { useSubmit } from "@/lib/client/use-submit";
import ResultView from "./ResultView";

/** One question at a time. Answers stay in this browser until the person finishes, so leaving and returning loses nothing. */
export default function Assessment({ kind, preset }: { kind: AssessmentKind; preset?: Answers }) {
  const def = DEFINITIONS[kind], questions = questionsOf(def), key = `assessment:${def.version}`, router = useRouter();
  const [answers, setAnswers] = useState<Answers>({});
  const [at, setAt] = useState(0);
  const [need, setNeed] = useState("");
  const [resumed, setResumed] = useState(false);
  const [local, setLocal] = useState<Result | null>(null);
  const heading = useRef<HTMLHeadingElement>(null), moved = useRef(false), started = useRef(false);
  const { send, errors, state } = useSubmit<{ token: string | null; result?: Result }>("/api/assessment", (d) => {
    localStorage.removeItem(key);
    if (d.token) router.push(`/assessment/result/${d.token}`); else if (d.result) { setLocal(d.result); window.scrollTo(0, 0); }
  });

  useEffect(() => {
    let saved: { answers: Answers; at: number } | null = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* damaged or blocked storage: start fresh */ }
    const a = { ...saved?.answers, ...preset };
    // Reading storage has to wait for the browser, so the first paint always shows question one.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(a).length) setAnswers(a);
    if (saved && saved.at > 0) { setAt(Math.min(saved.at, questions.length - 1)); setResumed(true); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [at]);

  const q = questions[at], section = def.sections.find((s) => s.questions.some((x) => x.id === q.id))!, value = answers[q.id] ?? "", last = at === questions.length - 1;
  const store = (a: Answers, n: number) => { try { localStorage.setItem(key, JSON.stringify({ answers: a, at: n })); } catch { /* private mode */ } };
  function go(n: number, a = answers) { moved.current = true; setNeed(""); setAt(n); store(a, n); }
  function next(a = answers) {
    if (!q.optional && !a[q.id]?.trim()) { setNeed(q.type === "single" ? "Choose the closest answer to continue." : "Please fill this in to continue."); return; }
    if (!last) return go(at + 1, a);
    void send({ step: "complete", kind, answers: a });
  }
  function set(v: string) {
    if (!started.current) { started.current = true; track("assessment_started", { kind }); }
    const a = { ...answers, [q.id]: v }; setAnswers(a); setNeed(""); store(a, at); return a;
  }

  if (local) return <div className="wrap py-14"><ResultView result={local} /><p className="mt-10 max-w-[60ch]">The written report isn&rsquo;t available right now. Write to <a className="tlink" href="mailto:contact@swapnilonline.com">contact@swapnilonline.com</a> and mention your score to discuss it.</p></div>;
  const busy = state !== "idle";
  return (
    <form className="wrap grid gap-x-20 gap-y-8 pb-24 pt-8 lg:grid-cols-[230px_minmax(0,640px)]" onSubmit={(e) => { e.preventDefault(); next(); }} noValidate>
      <ol className="flex flex-col gap-2.5 text-[15px] max-lg:hidden" aria-label="Sections">
        {def.sections.map((s) => { const i = def.sections.indexOf(s), c = def.sections.indexOf(section); return <li key={s.id} aria-current={i === c ? "step" : undefined} className={cn("border-l-2 py-0.5 pl-4", i < c ? "border-teal text-body" : i === c ? "border-accent font-semibold text-ink" : "border-line text-ink-soft")}>{s.title}</li>; })}
      </ol>
      <div>
        <div className="flex items-baseline justify-between text-[15px]"><span className="text-ink-soft"><span className="lg:hidden">{section.title}. </span>Question {at + 1} of {questions.length}</span>{resumed && <button type="button" className="tlink" onClick={() => { localStorage.removeItem(key); setAnswers({}); setResumed(false); go(0, {}); }}>Start again</button>}</div>
        <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={at} className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-teal transition-[width] duration-300" style={{ width: `${(at / questions.length) * 100}%` }} /></div>
        <div className="min-h-[430px] pt-10" key={q.id}>
          {section.questions[0].id === q.id && <p className="mb-3 text-ink-soft">{section.intro}</p>}
          <h2 ref={heading} tabIndex={-1} id="question" className="display-md outline-none">{q.prompt}{q.optional && <span className="ml-2 font-body text-[16px] font-normal tracking-normal text-ink-soft">optional</span>}</h2>
          {q.help && <p className="mt-2" id="help">{q.help}</p>}
          {q.type === "single" ? (
            <div role="radiogroup" aria-labelledby="question" className="mt-7 flex flex-col gap-2.5">
              {q.options!.map((o) => (
                <label key={o.value} className={cn("flex cursor-pointer items-center gap-3.5 rounded-md border bg-surface px-4 py-3.5 text-ink transition-colors hover:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent", value === o.value ? "border-accent bg-accent-soft" : "border-line-strong/50")}>
                  {/* A mouse or touch choice moves on by itself. Arrow keys only select, so keyboard users decide when to continue. */}
                  <input type="radio" name={q.id} value={o.value} checked={value === o.value} onChange={() => set(o.value)} onClick={(e) => { if (e.detail > 0 && !last) { const a = set(o.value); setTimeout(() => go(at + 1, a), 160); } }} className="size-[18px] shrink-0 accent-[var(--accent)]" />{o.label}
                </label>))}
            </div>
          ) : <input className="field mt-7" type={q.type === "url" ? "url" : "text"} inputMode={q.type === "url" ? "url" : undefined} aria-labelledby="question" aria-invalid={!!need || undefined} aria-describedby={need ? "need" : q.help ? "help" : undefined} value={value} maxLength={200} placeholder={q.placeholder} onChange={(e) => set(e.target.value)} />}
          <p id="need" role="alert" className="mt-4 min-h-6 font-medium text-danger">{need || errors.form}</p>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-5">
          <button type="button" className="btn btn-ghost" disabled={at === 0 || busy} onClick={() => go(at - 1)}><ArrowLeft size={17} aria-hidden="true" /> Back</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Working it out…" : last ? "See my score" : q.optional && !value ? "Skip" : "Next"} {!busy && <ArrowRight size={17} aria-hidden="true" />}</button>
        </div>
        <p className="mt-6 text-[14.5px] text-ink-soft">Your answers are kept in this browser until you finish. You see your score before we ask for an email address.</p>
      </div>
    </form>
  );
}
