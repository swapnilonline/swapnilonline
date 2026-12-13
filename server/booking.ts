import "server-only";
import { dateTime, isTimeZone, timeIn } from "@/lib/format";
import { openSlots, type Interval } from "@/lib/slots";
import { baseUrl } from "@/lib/site";
import { json, one, query, tx } from "./db";
import { sign, token } from "./crypto";
import { audit, logError, notify, SYSTEM } from "./log";
import { enqueue } from "./automation";
import { getLead, moveStage, rescoreLead } from "./leads";
import { sendEmail, sendWhatsapp } from "./messaging";
import { calendarBusy, calendarCreate, calendarDelete, calendarMove, calendarReady, razorpayLink, razorpayUsable } from "./integrations/providers";
import { isLocalDb } from "./db";
import { readSetting } from "./settings";

export type BookingType = "discovery" | "strategy" | "corporate";
export const TYPE_NAME: Record<BookingType, string> = { discovery: "discovery call", strategy: "Digital Strategy Consultation", corporate: "corporate consultation" };
/** The same names for the start of a line or a heading. */
export const typeTitle = (t: BookingType) => TYPE_NAME[t][0].toUpperCase() + TYPE_NAME[t].slice(1);
export type Appointment = {
  id: string; token: string; lead_id: string | null; customer_id: string | null; type: BookingType; status: "requested" | "pending_payment" | "confirmed" | "completed" | "cancelled" | "no_show";
  starts_at: Date | null; ends_at: Date | null; visitor_timezone: string; answers: Record<string, string>; fee: number; meeting_url: string | null; calendar_event_id: string | null;
  hold_expires_at: Date | null; outcome: string | null; is_sample: boolean; created_at: Date;
};
export class SlotTaken extends Error { constructor() { super("That time has just been taken"); } }

export const canTakePayment = () => razorpayUsable() || isLocalDb();

async function durationOf(type: BookingType) {
  const b = await readSetting("booking");
  return type === "discovery" ? b.discovery_minutes : b.strategy_minutes;
}

export async function listSlots(type: BookingType, now = new Date(), ignore?: string): Promise<Interval[]> {
  const b = await readSetting("booking");
  const until = new Date(now.getTime() + (b.availability.horizonDays + 1) * 86400_000);
  const rows = await query<{ starts_at: Date; ends_at: Date }>(
    `select starts_at, ends_at from appointments where (status = 'confirmed' or (status = 'pending_payment' and hold_expires_at > $3)) and ends_at > $1 and starts_at < $2 and id is distinct from $4
     union all select starts_at, ends_at from availability_blocks where ends_at > $1 and starts_at < $2`, [now, until, now, ignore ?? null]);
  const busy = rows.map((r) => ({ start: new Date(r.starts_at), end: new Date(r.ends_at) }));
  if (calendarReady()) {
    // If the calendar can't be read we'd rather show nothing than offer a time that isn't free.
    try { busy.push(...(await calendarBusy(now, until))); } catch (e) { await logError("calendar", e); throw new Error("Live availability is temporarily unavailable"); }
  }
  return openSlots(b.availability, await durationOf(type), busy, now);
}

const isOverlap = (e: unknown) => (e as { code?: string })?.code === "23P01" || /appointments_no_overlap/.test(String(e));

export async function createBooking(p: { type: BookingType; leadId: string; startsAt?: Date; timezone: string; answers: Record<string, string>; sample?: boolean }, now = new Date()): Promise<Appointment> {
  const b = await readSetting("booking");
  const tz = isTimeZone(p.timezone) ? p.timezone : "Asia/Kolkata";
  const base = [token(), p.leadId, p.type, tz, json(p.answers), p.sample ?? false];

  if (p.type === "corporate" || (p.type === "strategy" && b.strategy_fee > 0 && !canTakePayment())) {
    const a = (await one<Appointment>("insert into appointments (token, lead_id, type, visitor_timezone, answers, is_sample, status) values ($1,$2,$3,$4,$5,$6,'requested') returning *", base))!;
    await after(a, "requested");
    return a;
  }

  if (!p.startsAt) throw new Error("Choose a time");
  const minutes = await durationOf(p.type);
  const open = await listSlots(p.type, now);
  if (!open.some((s) => s.start.getTime() === p.startsAt!.getTime())) throw new SlotTaken();
  const ends = new Date(p.startsAt.getTime() + minutes * 60_000);
  const fee = p.type === "strategy" ? b.strategy_fee : 0;
  const paid = fee > 0;
  try {
    const a = await tx(async (t) => {
      await t.query("update appointments set status = 'cancelled', outcome = 'Payment not received' where status = 'pending_payment' and hold_expires_at <= $1", [now]);
      return (await one<Appointment>(
        "insert into appointments (token, lead_id, type, visitor_timezone, answers, is_sample, status, starts_at, ends_at, fee, hold_expires_at, meeting_url) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *",
        [...base, paid ? "pending_payment" : "confirmed", p.startsAt, ends, fee, paid ? new Date(now.getTime() + b.hold_minutes * 60_000) : null, b.meeting_url || null], t))!;
    });
    if (paid) await startPayment(a); else await confirm(a.id);
    return (await one<Appointment>("select * from appointments where id = $1", [a.id]))!;
  } catch (e) {
    if (isOverlap(e)) throw new SlotTaken();
    throw e;
  }
}

async function startPayment(a: Appointment) {
  const l = (await getLead(a.lead_id!))!;
  const { gst_rate } = await readSetting("billing");
  const { charge_gst } = await readSetting("booking");
  const amount = charge_gst ? Math.round(a.fee * (100 + gst_rate)) / 100 : a.fee;
  const pay = (await one<{ id: string }>("insert into payments (purpose, appointment_id, lead_id, provider, amount, is_sample) values ('consultation',$1,$2,$3,$4,$5) returning id", [a.id, a.lead_id, razorpayUsable() ? "razorpay" : "simulated", amount, a.is_sample]))!;
  let url = `${baseUrl()}/pay/test/${pay.id}?s=${sign("pay", pay.id)}`;
  if (razorpayUsable()) {
    try {
      const link = await razorpayLink({ amount, description: TYPE_NAME[a.type], reference: pay.id, name: l.name, email: l.email, phone: l.phone, callbackUrl: `${baseUrl()}/book/manage/${a.token}`, expiresAt: a.hold_expires_at ?? undefined });
      url = link.url;
      await query("update payments set provider_link_id = $2 where id = $1", [pay.id, link.id]);
    } catch (e) {
      await query("update appointments set status = 'cancelled', outcome = 'Payment link could not be created' where id = $1", [a.id]);
      throw e;
    }
  }
  await query("update payments set url = $2 where id = $1", [pay.id, url]);
  if (l.email) await sendEmail({ key: "booking_payment", to: l.email, leadId: l.id, vars: { ...vars(a, l.name), payment_url: url, amount: `₹${amount.toLocaleString("en-IN")}` } });
}

const vars = (a: Appointment, name: string) => ({
  first_name: name.split(" ")[0], meeting_type: TYPE_NAME[a.type], meeting_time: a.starts_at ? `${dateTime(a.starts_at, a.visitor_timezone)} (${a.visitor_timezone.replace(/_/g, " ")})` : "",
  meeting_clock: a.starts_at ? timeIn(a.starts_at, a.visitor_timezone) : "", meeting_link: a.meeting_url, manage_url: `${baseUrl()}/book/manage/${a.token}`,
});

/** Confirms a free booking, or a paid one after verified payment. Runs once however many times it is called. */
export async function confirm(id: string): Promise<boolean> {
  let a = await one<Appointment>("select * from appointments where id = $1", [id]);
  if (!a || !a.starts_at || (a.status === "confirmed" && a.hold_expires_at === null && a.calendar_event_id)) return false;
  if (a.status === "pending_payment" || a.status === "cancelled") {
    try {
      a = await one<Appointment>("update appointments set status = 'confirmed', hold_expires_at = null, outcome = null where id = $1 and status in ('pending_payment','cancelled') returning *", [id]);
    } catch (e) {
      if (!isOverlap(e)) throw e;
      // Paid after the hold ended and somebody else has the time. A person needs to sort this out.
      await notify("booking", "Paid booking needs a new time", "The slot was taken after the payment window closed. Contact the visitor to reschedule or refund.", "/admin/appointments");
      return false;
    }
    if (!a) return false;
  }
  if (calendarReady() && !a.calendar_event_id) {
    try {
      const l = await getLead(a.lead_id!);
      const ev = await calendarCreate({ summary: `${l?.business_name || l?.name || "Visitor"}: ${TYPE_NAME[a.type]}`, description: `${baseUrl()}/admin/leads/${a.lead_id}`, start: new Date(a.starts_at!), end: new Date(a.ends_at!), requestId: a.id });
      a = (await one<Appointment>("update appointments set calendar_event_id = $2, meeting_url = coalesce($3, meeting_url) where id = $1 returning *", [id, ev.id, ev.meetUrl]))!;
    } catch (e) { await logError("calendar", e, { appointment: id }); await notify("booking", "Calendar event wasn't created", "Add this meeting to your calendar by hand.", "/admin/appointments"); }
  }
  await after(a, "confirmed");
  return true;
}

async function scheduleReminders(a: Appointment) {
  const start = new Date(a.starts_at!), iso = start.toISOString();
  for (const [h, template] of [[24, "reminder_24h"], [1, "reminder_1h"]] as const) {
    const at = new Date(start.getTime() - h * 3600_000);
    if (at.getTime() > Date.now() + 15 * 60_000) await enqueue("booking_reminder", { appointment: a.id, template, starts: iso }, { runAt: at, leadId: a.lead_id, dedupe: `rem:${a.id}:${h}:${iso}` });
  }
  await enqueue("post_meeting", { appointment: a.id }, { runAt: new Date(new Date(a.ends_at!).getTime() + 2 * 3600_000), leadId: a.lead_id, dedupe: `post:${a.id}:${iso}` });
}

async function after(a: Appointment, what: "confirmed" | "requested") {
  const l = await getLead(a.lead_id!);
  if (!l) return;
  const when = a.starts_at ? dateTime(a.starts_at) : "time to be agreed";
  await query("insert into lead_activities (lead_id, type, summary) values ($1,'booking',$2)", [l.id, `${what === "confirmed" ? "Booked" : "Requested"} a ${TYPE_NAME[a.type]}, ${when}`]);
  await moveStage(l.id, "consultation_booked", SYSTEM, { onlyForward: true });
  await rescoreLead(l.id);
  await notify("booking", `${what === "confirmed" ? "Booked" : "Requested"}: ${TYPE_NAME[a.type]}`, `${l.business_name || l.name}, ${when}`, `/admin/leads/${l.id}`);
  if (what === "requested") { if (l.email) await sendEmail({ key: "enquiry_received", to: l.email, leadId: l.id, vars: { first_name: l.name.split(" ")[0] } }); return; }
  await scheduleReminders(a);
  if (l.email) await sendEmail({ key: "booking_confirmed", to: l.email, leadId: l.id, vars: vars(a, l.name), attachments: [{ filename: "invite.ics", content: Buffer.from(ics(a)) }] });
  if (l.phone) await sendWhatsapp({ key: "wa_booking_confirmed", to: l.phone, leadId: l.id, vars: vars(a, l.name) });
}

export async function reschedule(tok: string, startsAt: Date, now = new Date()): Promise<Appointment> {
  const a = await one<Appointment>("select * from appointments where token = $1", [tok]);
  if (!a || a.status !== "confirmed" || new Date(a.starts_at!) < now) throw new Error("This meeting can't be moved");
  if (!(await listSlots(a.type, now, a.id)).some((s) => s.start.getTime() === startsAt.getTime())) throw new SlotTaken();
  const ends = new Date(startsAt.getTime() + (await durationOf(a.type)) * 60_000);
  let b: Appointment;
  try { b = (await one<Appointment>("update appointments set starts_at = $2, ends_at = $3 where id = $1 and status = 'confirmed' returning *", [a.id, startsAt, ends]))!; } catch (e) { if (isOverlap(e)) throw new SlotTaken(); throw e; }
  if (b.calendar_event_id) await calendarMove(b.calendar_event_id, startsAt, ends).catch((e) => logError("calendar", e));
  // Old reminders notice the changed start time and skip themselves.
  await scheduleReminders(b);
  const l = await getLead(b.lead_id!);
  await query("insert into lead_activities (lead_id, type, summary) values ($1,'booking',$2)", [b.lead_id, `Moved the meeting to ${dateTime(startsAt)}`]);
  await notify("booking", "Meeting moved", `${l?.business_name || l?.name}: ${dateTime(startsAt)}`, `/admin/leads/${b.lead_id}`);
  if (l?.email) await sendEmail({ key: "booking_confirmed", to: l.email, leadId: l.id, vars: vars(b, l.name), attachments: [{ filename: "invite.ics", content: Buffer.from(ics(b, 1)) }] });
  return b;
}

export async function cancelBooking(where: { token?: string; id?: string }, by: { id: string | null; label: string } = SYSTEM): Promise<boolean> {
  const a = await one<Appointment>(`update appointments set status = 'cancelled' where ${where.token ? "token" : "id"} = $1 and status in ('requested','pending_payment','confirmed') returning *`, [where.token ?? where.id]);
  if (!a) return false;
  await audit(by, "appointment.cancel", "appointment", a.id);
  if (a.calendar_event_id) await calendarDelete(a.calendar_event_id).catch((e) => logError("calendar", e));
  const l = a.lead_id ? await getLead(a.lead_id) : null;
  if (!l) return true;
  await query("insert into lead_activities (lead_id, type, summary) values ($1,'booking','Meeting cancelled')", [l.id]);
  const paid = await one("select 1 from payments where appointment_id = $1 and status = 'paid'", [a.id]);
  await notify("booking", "Meeting cancelled", `${l.business_name || l.name}${paid ? ". It was paid: decide on a refund or a new time." : ""}`, `/admin/leads/${l.id}`);
  if (l.email && a.starts_at) await sendEmail({ key: "booking_cancelled", to: l.email, leadId: l.id, vars: vars(a, l.name) });
  return true;
}

export async function expireHolds(now = new Date()): Promise<number> {
  const rows = await query<{ id: string }>("update appointments set status = 'cancelled', outcome = 'Payment not received' where status = 'pending_payment' and hold_expires_at <= $1 returning id", [now]);
  if (rows.length) await query("update payments set status = 'expired' where appointment_id = any($1) and status = 'created'", [rows.map((r) => r.id)]);
  return rows.length;
}

const z = (d: Date) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
export function ics(a: Pick<Appointment, "id" | "type" | "starts_at" | "ends_at" | "meeting_url" | "token">, sequence = 0): string {
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//swapnilonline.com//Booking//EN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${a.id}@swapnilonline.com`, `SEQUENCE:${sequence}`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(a.starts_at!)}`, `DTEND:${z(a.ends_at!)}`,
    `SUMMARY:${esc(`Swapnil Shiwalay: ${TYPE_NAME[a.type]}`)}`, ...(a.meeting_url ? [`LOCATION:${esc(a.meeting_url)}`] : []),
    `DESCRIPTION:${esc(`Reschedule or cancel: ${baseUrl()}/book/manage/${a.token}`)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
