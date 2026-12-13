const inrFmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2Fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });

export const IST = "Asia/Kolkata";

export const inr = (n: number) => inrFmt.format(n);
/** Paise shown only when there are any. Used on invoices. */
export const inrExact = (n: number) => (Number.isInteger(n) ? inrFmt.format(n) : inr2Fmt.format(n));
export const num = (n: number, digits?: number) => (digits === undefined ? numFmt.format(n) : n.toLocaleString("en-IN", { maximumFractionDigits: digits }));

/** ₹4.2 lakh, ₹1.5 crore. For headlines and chart labels, never for invoices. */
export function inrShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  const f = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: v < 10 ? 2 : 1 });
  if (a >= 1e7) return `${sign}₹${f(a / 1e7)} crore`;
  if (a >= 1e5) return `${sign}₹${f(a / 1e5)} lakh`;
  return inr(n);
}

export function pct(n: number, digits = 1): string {
  return `${n.toLocaleString("en-IN", { maximumFractionDigits: digits })}%`;
}

export function dateIST(d: Date | string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }): string {
  const v = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00+05:30`) : new Date(d);
  return v.toLocaleDateString("en-IN", { timeZone: IST, ...opts });
}

export function dateTime(d: Date | string, timeZone = IST): string {
  return new Date(d).toLocaleString("en-IN", {
    timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  });
}

export function timeIn(d: Date | string, timeZone = IST): string {
  return new Date(d).toLocaleTimeString("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });
}

/** Calendar date (YYYY-MM-DD) of an instant in a zone. */
export function ymd(d: Date, timeZone = IST): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function isTimeZone(tz: string): boolean {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}
