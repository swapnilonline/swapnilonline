import { aiReadiness } from "./ai-readiness";
import { health } from "./health";
import type { Answers, AssessmentKind, Definition, Opportunity, Question, Result } from "./types";

export * from "./types";
export const DEFINITIONS: Record<AssessmentKind, Definition> = { health, ai_readiness: aiReadiness };

export const questionsOf = (def: Definition): Question[] => def.sections.flatMap((s) => s.questions);

/** Returns only known questions with valid answers, plus the ids of required questions still missing. */
export function cleanAnswers(def: Definition, raw: Record<string, unknown>): { answers: Answers; missing: string[] } {
  const answers: Answers = {};
  const missing: string[] = [];
  for (const q of questionsOf(def)) {
    const v = raw[q.id];
    const s = typeof v === "string" ? v.trim() : "";
    const ok = q.type === "single" ? !!q.options?.some((o) => o.value === s) : s.length > 0 && s.length <= 200;
    if (ok) answers[q.id] = s;
    else if (!q.optional) missing.push(q.id);
  }
  return { answers, missing };
}

const pointsFor = (q: Question, a: Answers) => q.options?.find((o) => o.value === a[q.id])?.points ?? 0;
const maxPoints = (q: Question) => Math.max(0, ...(q.options ?? []).map((o) => o.points ?? 0));

/** Deterministic: the same answers always give the same score, opportunities and plan. */
export function score(def: Definition, answers: Answers): Result {
  const qs = questionsOf(def);
  const categories = def.categories.map((c) => ({
    ...c,
    score: qs.filter((q) => q.category === c.id).reduce((n, q) => n + pointsFor(q, answers), 0),
  }));
  const total = categories.reduce((n, c) => n + c.score, 0);
  const band = def.bands.find((b) => total >= b.min)!;

  const all: Opportunity[] = def.advice
    .map((adv) => {
      const q = qs.find((x) => x.id === adv.question)!;
      const max = maxPoints(q);
      const gain = max - pointsFor(q, answers);
      const share = gain / max;
      const { question, ...rest } = adv;
      return {
        ...rest, question, gain,
        category: def.categories.find((c) => c.id === q.category)!.label,
        impact: (gain >= 5 ? "high" : gain >= 3 ? "medium" : "low") as Opportunity["impact"],
        share,
      };
    })
    .filter((o) => o.gain > 0)
    // Biggest gap first; when two gaps are equal, the one that is proportionally weaker, then the easier one.
    .sort((a, b) => b.gain - a.gain || b.share - a.share || EFFORT[a.effort] - EFFORT[b.effort])
    .map(({ question: _q, share: _s, ...o }) => o);

  const opportunities = all.slice(0, 5);
  // The first month takes the easy, valuable things first.
  const quick = [...opportunities].sort((a, b) => EFFORT[a.effort] - EFFORT[b.effort] || b.gain - a.gain);
  const plan30 = quick.slice(0, 4).map((o) => o.first);
  if (plan30.length === 0) plan30.push("Keep your current rhythm, and review the five numbers behind your results once this month.");

  const roadmap90 = [
    { period: "Days 1 to 30", focus: "Fix what is quick and visible", steps: plan30 },
    { period: "Days 31 to 60", focus: "Build the missing system", steps: quick.slice(0, 2).map((o) => o.action) },
    { period: "Days 61 to 90", focus: "Connect and measure", steps: [...quick.slice(2, 4).map((o) => o.action), "Retake this assessment and compare the two scores."] },
  ];
  if (roadmap90[1].steps.length === 0) roadmap90[1].steps.push("Choose one existing process and remove a manual step from it.");

  return {
    kind: def.kind, version: def.version, total, band: band.label, summary: band.summary,
    categories, opportunities, plan30, roadmap90,
    services: [...new Set(opportunities.map((o) => o.service))].slice(0, 3),
  };
}

const EFFORT = { low: 0, medium: 1, high: 2 } as const;
