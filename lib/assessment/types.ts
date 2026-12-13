export type AssessmentKind = "health" | "ai_readiness";

export type AnswerOption = { value: string; label: string; points?: number };

export type Question = {
  id: string;
  /** Question wording, first person plural avoided: we are asking about "your" business. */
  prompt: string;
  help?: string;
  type: "single" | "text" | "url";
  options?: AnswerOption[];
  /** Scoring category. Profile questions have none and never affect the score. */
  category?: string;
  optional?: boolean;
  placeholder?: string;
};

export type Section = { id: string; title: string; intro: string; questions: Question[] };

export type Category = { id: string; label: string; max: number };

export type Band = { min: number; label: string; summary: string };

export type Advice = {
  /** Question whose weak answer triggers this advice. */
  question: string;
  title: string;
  why: string;
  action: string;
  /** First practical step, small enough for the first 30 days. */
  first: string;
  effort: "low" | "medium" | "high";
  service: string;
};

export type Definition = {
  kind: AssessmentKind;
  version: string;
  name: string;
  minutes: string;
  sections: Section[];
  categories: Category[];
  bands: Band[]; // highest first
  advice: Advice[];
};

export type Answers = Record<string, string>;

export type CategoryScore = { id: string; label: string; score: number; max: number };

export type Opportunity = {
  category: string;
  title: string;
  why: string;
  action: string;
  first: string;
  effort: "low" | "medium" | "high";
  /** Points still available on the question behind this advice. Drives the order. */
  gain: number;
  impact: "high" | "medium" | "low";
  service: string;
};

export type Result = {
  kind: AssessmentKind;
  version: string;
  total: number;
  band: string;
  summary: string;
  categories: CategoryScore[];
  opportunities: Opportunity[];
  plan30: string[];
  roadmap90: { period: string; focus: string; steps: string[] }[];
  services: string[];
};
