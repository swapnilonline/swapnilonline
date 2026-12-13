import { describe, expect, it } from "vitest";
import { DEFINITIONS, cleanAnswers, questionsOf, score, type Answers, type Definition } from "@/lib/assessment";

const pick = (def: Definition, best: boolean): Answers =>
  Object.fromEntries(questionsOf(def).filter((q) => q.type === "single").map((q) => {
    const sorted = [...q.options!].sort((a, b) => (a.points ?? 0) - (b.points ?? 0));
    return [q.id, (best ? sorted.at(-1)! : sorted[0]).value];
  }));

describe.each(Object.values(DEFINITIONS))("$name", (def) => {
  it("has category maximums that add up to 100", () => {
    expect(def.categories.reduce((n, c) => n + c.max, 0)).toBe(100);
  });
  it("gives each category exactly the points its questions can earn", () => {
    for (const c of def.categories) {
      const reachable = questionsOf(def).filter((q) => q.category === c.id).reduce((n, q) => n + Math.max(...q.options!.map((o) => o.points ?? 0)), 0);
      expect(reachable, c.id).toBe(c.max);
    }
  });
  it("scores 100 for the best answers with nothing left to fix", () => {
    const r = score(def, pick(def, true));
    expect(r.total).toBe(100);
    expect(r.opportunities).toHaveLength(0);
    expect(r.plan30.length).toBeGreaterThan(0);
    expect(r.roadmap90.every((p) => p.steps.length > 0)).toBe(true);
  });
  it("gives five prioritised opportunities for the weakest answers", () => {
    const r = score(def, pick(def, false));
    expect(r.total).toBeLessThan(15);
    expect(r.opportunities).toHaveLength(5);
    const gains = r.opportunities.map((o) => o.gain);
    expect(gains).toEqual([...gains].sort((a, b) => b - a));
  });
  it("is deterministic", () => {
    const a = pick(def, false);
    expect(score(def, a)).toEqual(score(def, { ...a }));
  });
  it("has advice for every scored question, and only for real questions", () => {
    const scored = questionsOf(def).filter((q) => q.category).map((q) => q.id).sort();
    expect(def.advice.map((a) => a.question).sort()).toEqual(scored);
  });
});

describe("bands", () => {
  const def = DEFINITIONS.health;
  it.each([[0, "Foundation Needs Attention"], [39, "Foundation Needs Attention"], [40, "Significant Improvement Opportunities"], [59, "Significant Improvement Opportunities"], [60, "Established Digital Foundation"], [79, "Established Digital Foundation"], [80, "Advanced Digital Operations"], [100, "Advanced Digital Operations"]])("%i is %s", (n, label) => {
    expect(def.bands.find((b) => n >= b.min)!.label).toBe(label);
  });
});

describe("cleanAnswers", () => {
  it("drops unknown questions and invalid options, and reports what is missing", () => {
    const { answers, missing } = cleanAnswers(DEFINITIONS.health, { industry: "manufacturing", turnover: "a trillion", hacker: "1", business_name: "  Acme  " });
    expect(answers).toEqual({ industry: "manufacturing", business_name: "Acme" });
    expect(missing).toContain("turnover");
    expect(missing).not.toContain("website_url");
  });
});
