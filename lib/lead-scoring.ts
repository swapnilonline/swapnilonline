/**
 * Sales qualification score, 0 to 100. Separate from the business health score on purpose:
 * a business with a poor health score can be an excellent lead.
 * The points live in site_settings ("lead_scoring") so they can be changed without a deploy.
 */
export type ScoringRules = {
  version: string;
  budget: Record<string, number>; // max 25
  authority: { yes: number; unknown: number; no: number }; // max 20
  requirement: { service: number; challenge: number; detail: number }; // max 20
  urgency: Record<string, number>; // max 15
  fit: { turnover: Record<string, number>; industry: Record<string, number> }; // max 10
  engagement: { assessment: number; audit: number; booking: number; repeat: number }; // max 10
  bands: { high_priority: number; qualified: number; nurture: number };
};

export const DEFAULT_RULES: ScoringRules = {
  version: "default-1",
  budget: { none: 3, lt_25k: 5, "25_50k": 14, "50k_1l": 20, "1_5l": 25, gt_5l: 25 },
  authority: { yes: 20, unknown: 8, no: 4 },
  requirement: { service: 8, challenge: 6, detail: 6 },
  urgency: { now: 15, quarter: 11, half: 6, exploring: 2 },
  fit: {
    turnover: { lt_1cr: 1, "1_10cr": 4, "10_50cr": 7, "50_100cr": 7, gt_100cr: 6, undisclosed: 3 },
    industry: { manufacturing: 3, industrial_supply: 3, export: 3, professional_services: 3, healthcare: 3, ecommerce: 3, real_estate: 2, education: 2, other: 1 },
  },
  engagement: { assessment: 4, audit: 2, booking: 4, repeat: 2 },
  bands: { high_priority: 80, qualified: 60, nurture: 40 },
};

export const DIMENSIONS = [
  { id: "budget", label: "Budget compatibility", max: 25 },
  { id: "authority", label: "Decision-making authority", max: 20 },
  { id: "requirement", label: "Business requirement", max: 20 },
  { id: "urgency", label: "Implementation urgency", max: 15 },
  { id: "fit", label: "Business fit", max: 10 },
  { id: "engagement", label: "Engagement", max: 10 },
] as const;
export type DimensionId = (typeof DIMENSIONS)[number]["id"];

export type ScoreInput = {
  marketing_budget?: string | null;
  is_decision_maker?: boolean | null;
  service_interest?: string[] | null;
  challenge?: string | null;
  detail?: string | null;
  timeline?: string | null;
  turnover_range?: string | null;
  industry?: string | null;
  hasAssessment?: boolean;
  hasAudit?: boolean;
  hasBooking?: boolean;
  touches?: number;
};

export type QualificationClass = "high_priority" | "qualified" | "nurture" | "educational";
export type LeadScore = { total: number; class: QualificationClass; breakdown: Record<DimensionId, number>; version: string };

export function classify(total: number, bands = DEFAULT_RULES.bands): QualificationClass {
  if (total >= bands.high_priority) return "high_priority";
  if (total >= bands.qualified) return "qualified";
  if (total >= bands.nurture) return "nurture";
  return "educational";
}

export function scoreLead(i: ScoreInput, r: ScoringRules = DEFAULT_RULES): LeadScore {
  const cap = (id: DimensionId, n: number) => Math.round(Math.min(DIMENSIONS.find((d) => d.id === id)!.max, Math.max(0, n)));
  const breakdown: Record<DimensionId, number> = {
    budget: cap("budget", r.budget[i.marketing_budget ?? ""] ?? 0),
    authority: cap("authority", i.is_decision_maker === true ? r.authority.yes : i.is_decision_maker === false ? r.authority.no : r.authority.unknown),
    requirement: cap("requirement",
      (i.service_interest?.length ? r.requirement.service : 0) + (i.challenge ? r.requirement.challenge : 0) + ((i.detail?.trim().length ?? 0) >= 20 ? r.requirement.detail : 0)),
    urgency: cap("urgency", r.urgency[i.timeline ?? ""] ?? 0),
    fit: cap("fit", (r.fit.turnover[i.turnover_range ?? ""] ?? 0) + (r.fit.industry[i.industry ?? ""] ?? 0)),
    engagement: cap("engagement",
      (i.hasAssessment ? r.engagement.assessment : 0) + (i.hasAudit ? r.engagement.audit : 0) + (i.hasBooking ? r.engagement.booking : 0) + ((i.touches ?? 0) > 1 ? r.engagement.repeat : 0)),
  };
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { total, class: classify(total, r.bands), breakdown, version: r.version };
}
