import { redact } from "@/lib/redact";
import { describe, expect, it } from "vitest";
import { calculate } from "@/lib/calculator";
import { DIMENSIONS, classify, scoreLead } from "@/lib/lead-scoring";
import { DEFAULT_AVAILABILITY, openSlots, zonedToUtc } from "@/lib/slots";
import { DEFAULT_MESSAGING, frequencyDelay, outsideQuietHours, stepTime } from "@/lib/sequence-rules";
import { inr, inrShort } from "@/lib/format";

describe("calculator", () => {
  it("follows the published formula", () => {
    const r = calculate({ leads: 100, currentRate: 5, saleValue: 50_000, margin: 30, desiredRate: 8, followUp: 60 });
    expect(r).toMatchObject({ currentCustomers: 5, currentRevenue: 250_000, potentialCustomers: 8, potentialRevenue: 400_000, incrementalRevenue: 150_000, incrementalProfit: 45_000, annualRevenue: 1_800_000, unfollowed: 40 });
  });
  it("never returns NaN and caps percentages", () => {
    const r = calculate({ leads: NaN, currentRate: 500, saleValue: -1, margin: 30, desiredRate: 8, followUp: 60 });
    expect(Object.values(r).every(Number.isFinite)).toBe(true);
  });
  it("shows a lower target honestly as a negative difference", () => {
    expect(calculate({ leads: 100, currentRate: 10, saleValue: 100, margin: 50, desiredRate: 5, followUp: 0 }).incrementalRevenue).toBe(-500);
  });
});

describe("lead scoring", () => {
  it("has dimensions that add up to 100", () => expect(DIMENSIONS.reduce((n, d) => n + d.max, 0)).toBe(100));
  it("gives the ideal lead 100", () => {
    const s = scoreLead({ marketing_budget: "1_5l", is_decision_maker: true, service_interest: ["x"], challenge: "few_enquiries", detail: "We need enquiries from OEM buyers in Pune", timeline: "now", turnover_range: "10_50cr", industry: "manufacturing", hasAssessment: true, hasAudit: true, hasBooking: true });
    expect(s.total).toBe(100);
    expect(s.class).toBe("high_priority");
  });
  it("gives an anonymous lead a low score, not an error", () => expect(scoreLead({}).class).toBe("educational"));
  it.each([[80, "high_priority"], [79, "qualified"], [60, "qualified"], [59, "nurture"], [40, "nurture"], [39, "educational"]] as const)("classifies %i as %s", (n, c) => expect(classify(n)).toBe(c));
});

describe("booking slots", () => {
  const now = new Date("2026-12-14T04:30:00Z"); // Monday 10:00 IST
  it("converts IST wall time to UTC", () => expect(zonedToUtc("2026-12-14", "11:00", "Asia/Kolkata").toISOString()).toBe("2026-12-14T05:30:00.000Z"));
  it("handles daylight saving", () => {
    expect(zonedToUtc("2026-07-01", "09:00", "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
    expect(zonedToUtc("2026-12-01", "09:00", "America/New_York").toISOString()).toBe("2026-12-01T14:00:00.000Z");
  });
  it("respects notice, weekends and closing time", () => {
    const s = openSlots(DEFAULT_AVAILABILITY, 60, [], now);
    expect(s[0].start.toISOString()).toBe("2026-12-15T05:30:00.000Z"); // Tuesday 11:00 IST, not today
    for (const x of s) {
      expect([0, 6]).not.toContain(new Date(x.start.getTime() + 5.5 * 3600_000).getUTCDay());
      expect(new Date(x.end.getTime() + 5.5 * 3600_000).getUTCHours()).toBeLessThanOrEqual(18);
    }
  });
  it("removes busy times with a buffer on both sides", () => {
    const busy = [{ start: new Date("2026-12-15T05:30:00Z"), end: new Date("2026-12-15T05:50:00Z") }];
    const first = openSlots(DEFAULT_AVAILABILITY, 20, busy, now)[0];
    expect(first.start.toISOString()).toBe("2026-12-15T06:30:00.000Z"); // 12:00, because 11:30 falls inside the buffer
  });
});

describe("messaging rules", () => {
  it("moves night sends to the morning", () => {
    expect(outsideQuietHours(new Date("2026-12-14T16:00:00Z"), DEFAULT_MESSAGING).toISOString()).toBe("2026-12-15T03:30:00.000Z"); // 21:30 IST → 09:00 next day
    expect(outsideQuietHours(new Date("2026-12-14T00:00:00Z"), DEFAULT_MESSAGING).toISOString()).toBe("2026-12-14T03:30:00.000Z");
  });
  it("leaves daytime sends alone", () => {
    const d = new Date("2026-12-14T06:00:00Z");
    expect(outsideQuietHours(d, DEFAULT_MESSAGING)).toEqual(d);
  });
  it("sends day 0 at once and later steps at 10:00 IST", () => {
    const t = new Date("2026-12-14T16:00:00Z");
    expect(stepTime(t, 0, DEFAULT_MESSAGING)).toEqual(t);
    expect(stepTime(t, 3, DEFAULT_MESSAGING).toISOString()).toBe("2026-12-17T04:30:00.000Z");
  });
  it("limits frequency", () => {
    const now = new Date("2026-12-14T06:00:00Z");
    const ago = (h: number) => new Date(now.getTime() - h * 3600_000);
    expect(frequencyDelay([], now, DEFAULT_MESSAGING)).toBeNull();
    expect(frequencyDelay([ago(5)], now, DEFAULT_MESSAGING)).toEqual(new Date(now.getTime() + 15 * 3600_000));
    expect(frequencyDelay([ago(160), ago(120), ago(80), ago(40)], now, DEFAULT_MESSAGING)).toEqual(new Date(now.getTime() + 8 * 3600_000));
    expect(frequencyDelay([ago(400), ago(50)], now, DEFAULT_MESSAGING)).toBeNull();
  });
});

describe("currency", () => {
  it("uses Indian grouping", () => expect(inr(1234567)).toBe("₹12,34,567"));
  it("shortens to lakh and crore", () => { expect(inrShort(450000)).toBe("₹4.5 lakh"); expect(inrShort(12_000_000)).toBe("₹1.2 crore"); });
});

describe("contact details and outside AI", () => {
  it("removes emails and phone numbers but keeps amounts and dates", () => {
    expect(redact("I'm Asha, asha.k@example.co.in, call +91 98190-00000 or 9819000000.")).toBe("I'm Asha, [email removed], call [number removed] or [number removed].");
    expect(redact("Budget ₹1,00,000 a month, turnover 25 crore, start 14 Dec 2026, 2,500 orders")).toBe("Budget ₹1,00,000 a month, turnover 25 crore, start 14 Dec 2026, 2,500 orders");
  });
});
