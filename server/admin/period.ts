import "server-only";
import { ymd } from "@/lib/format";
import { zonedToUtc } from "@/lib/slots";
import { isLocalDb, one } from "../db";

export const PERIODS: [string, string][] = [["month", "This month"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"]];
/** Report ranges start at midnight in India. */
export function period(key: string, now = new Date()): { key: string; from: Date; to: Date } {
  const k = PERIODS.some(([v]) => v === key) ? key : "month", today = ymd(now);
  const from = k === "month" ? `${today.slice(0, 8)}01` : ymd(new Date(now.getTime() - (Number(k) - 1) * 86400_000));
  return { key: k, from: zonedToUtc(from, "00:00", "Asia/Kolkata"), to: now };
}
/** Sample rows count only while the database has nothing else in it, and the page always says so. */
export async function sampleMode(choice: string): Promise<{ has: boolean; on: boolean }> {
  const r = (await one<{ has: boolean; real: boolean }>("select exists(select 1 from leads where is_sample) as has, exists(select 1 from leads where not is_sample and deleted_at is null) as real"))!;
  return { has: r.has, on: r.has && (choice ? choice === "1" : isLocalDb() && !r.real) };
}
