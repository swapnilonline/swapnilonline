/** Business opportunity calculator. Pure arithmetic on the visitor's own inputs: no benchmarks, no forecasts. */
export type CalcInput = {
  leads: number; // per month
  currentRate: number; // %
  saleValue: number; // ₹ per customer
  margin: number; // % gross margin
  desiredRate: number; // %
  followUp: number; // % of leads that get a follow-up
};

export type CalcResult = {
  currentCustomers: number;
  currentRevenue: number;
  potentialCustomers: number;
  potentialRevenue: number;
  incrementalRevenue: number;
  incrementalProfit: number;
  annualRevenue: number;
  annualProfit: number;
  /** Enquiries a month that currently get no follow-up. */
  unfollowed: number;
};

export const CALC_DEFAULTS: CalcInput = { leads: 100, currentRate: 5, saleValue: 50_000, margin: 30, desiredRate: 8, followUp: 60 };

export const CALC_LIMITS: Record<keyof CalcInput, { min: number; max: number; step: number }> = {
  leads: { min: 0, max: 5000, step: 5 },
  currentRate: { min: 0, max: 100, step: 0.5 },
  saleValue: { min: 0, max: 5_000_000, step: 1000 },
  margin: { min: 0, max: 100, step: 1 },
  desiredRate: { min: 0, max: 100, step: 0.5 },
  followUp: { min: 0, max: 100, step: 5 },
};

const clamp = (v: number, min: number, max: number) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);

export function sanitise(i: CalcInput): CalcInput {
  const out = { ...i };
  // Typed values may exceed the slider's range, but never go negative; percentages stop at 100.
  (Object.keys(CALC_LIMITS) as (keyof CalcInput)[]).forEach((k) => {
    const isPct = k === "currentRate" || k === "desiredRate" || k === "margin" || k === "followUp";
    out[k] = clamp(i[k], 0, isPct ? 100 : 1e9);
  });
  return out;
}

export function calculate(raw: CalcInput): CalcResult {
  const i = sanitise(raw);
  const currentCustomers = (i.leads * i.currentRate) / 100;
  const potentialCustomers = (i.leads * i.desiredRate) / 100;
  const currentRevenue = currentCustomers * i.saleValue;
  const potentialRevenue = potentialCustomers * i.saleValue;
  const incrementalRevenue = potentialRevenue - currentRevenue;
  const incrementalProfit = (incrementalRevenue * i.margin) / 100;
  return {
    currentCustomers, currentRevenue, potentialCustomers, potentialRevenue, incrementalRevenue, incrementalProfit,
    annualRevenue: incrementalRevenue * 12,
    annualProfit: incrementalProfit * 12,
    unfollowed: (i.leads * (100 - i.followUp)) / 100,
  };
}
