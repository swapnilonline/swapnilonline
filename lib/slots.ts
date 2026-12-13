import { ymd } from "./format";

/** Weekly working hours in the host's time zone. Key 0 is Sunday. Times are "HH:MM". */
export type Availability = {
  timezone: string;
  hours: Record<string, [string, string][]>;
  bufferMinutes: number;
  minNoticeHours: number;
  horizonDays: number;
  stepMinutes: number;
};

export const DEFAULT_AVAILABILITY: Availability = {
  timezone: "Asia/Kolkata",
  hours: {
    1: [["11:00", "13:00"], ["15:00", "18:00"]],
    2: [["11:00", "13:00"], ["15:00", "18:00"]],
    3: [["11:00", "13:00"], ["15:00", "18:00"]],
    4: [["11:00", "13:00"], ["15:00", "18:00"]],
    5: [["11:00", "13:00"], ["15:00", "18:00"]],
  },
  bufferMinutes: 15,
  minNoticeHours: 18,
  horizonDays: 21,
  stepMinutes: 30,
};

export type Interval = { start: Date; end: Date };

/** The instant at which the wall clock in `tz` shows the given date and time. Two passes settle DST edges. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const target = Date.parse(`${date}T${time}:00Z`);
  let guess = target;
  for (let n = 0; n < 2; n++) guess = target - offsetMs(new Date(guess), tz);
  return new Date(guess);
}

function offsetMs(at: Date, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(at).map((x) => [x.type, x.value]),
  );
  return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - Math.floor(at.getTime() / 1000) * 1000;
}

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export function openSlots(a: Availability, durationMin: number, busy: Interval[], now = new Date()): Interval[] {
  const out: Interval[] = [];
  const earliest = new Date(now.getTime() + a.minNoticeHours * 3600_000);
  const buffer = a.bufferMinutes * 60_000;
  const padded = busy.map((b) => ({ start: new Date(b.start.getTime() - buffer), end: new Date(b.end.getTime() + buffer) }));
  const today = ymd(now, a.timezone);
  for (let d = 0; d <= a.horizonDays; d++) {
    const day = new Date(Date.parse(`${today}T12:00:00Z`) + d * 86400_000);
    const date = day.toISOString().slice(0, 10);
    for (const [from, to] of a.hours[String(day.getUTCDay())] ?? []) {
      const close = zonedToUtc(date, to, a.timezone).getTime();
      for (let t = zonedToUtc(date, from, a.timezone).getTime(); t + durationMin * 60_000 <= close; t += a.stepMinutes * 60_000) {
        const slot = { start: new Date(t), end: new Date(t + durationMin * 60_000) };
        if (slot.start >= earliest && !padded.some((b) => overlaps(slot, b))) out.push(slot);
      }
    }
  }
  return out;
}
