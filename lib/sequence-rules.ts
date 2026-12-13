import { zonedToUtc } from "./slots";
import { IST, ymd } from "./format";

/** Guard rails applied to every marketing message, whatever the sequence says. */
export type MessagingRules = {
  /** Local hours in which marketing may be sent. */
  sendFrom: string;
  sendTo: string;
  maxPerWeek: number;
  minHoursBetween: number;
};
export const DEFAULT_MESSAGING: MessagingRules = { sendFrom: "09:00", sendTo: "19:00", maxPerWeek: 4, minHoursBetween: 20 };

/** Moves a send time out of quiet hours, to the next morning opening. */
export function outsideQuietHours(at: Date, r: MessagingRules, tz = IST): Date {
  const date = ymd(at, tz);
  const open = zonedToUtc(date, r.sendFrom, tz);
  const close = zonedToUtc(date, r.sendTo, tz);
  if (at < open) return open;
  if (at < close) return at;
  return zonedToUtc(ymd(new Date(at.getTime() + 86400_000), tz), r.sendFrom, tz);
}

export function stepTime(enrolledAt: Date, dayOffset: number, r: MessagingRules): Date {
  if (dayOffset === 0) return enrolledAt; // the requested resource is delivered immediately
  const date = ymd(new Date(enrolledAt.getTime() + dayOffset * 86400_000));
  return zonedToUtc(date, "10:00", IST) < zonedToUtc(date, r.sendFrom, IST) ? zonedToUtc(date, r.sendFrom, IST) : zonedToUtc(date, "10:00", IST);
}

/** Pipeline stages in which promotional nurturing must not run. */
export const NURTURE_STOP_STAGES = ["consultation_booked", "consultation_completed", "proposal_sent", "negotiation", "won", "lost"];

/** Earliest allowed send given recent marketing to the same address, or null when it may go now. */
export function frequencyDelay(recent: Date[], now: Date, r: MessagingRules): Date | null {
  const week = recent.filter((d) => now.getTime() - d.getTime() < 7 * 86400_000).sort((a, b) => a.getTime() - b.getTime());
  if (week.length >= r.maxPerWeek) return new Date(week[week.length - r.maxPerWeek].getTime() + 7 * 86400_000);
  const last = week.at(-1);
  if (last && now.getTime() - last.getTime() < r.minHoursBetween * 3600_000) return new Date(last.getTime() + r.minHoursBetween * 3600_000);
  return null;
}
