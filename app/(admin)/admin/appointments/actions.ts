"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actor } from "@/server/auth";
import { cancelBooking, confirm, SlotTaken } from "@/server/booking";
import { one, query } from "@/server/db";
import { moveStage } from "@/server/leads";
import { audit } from "@/server/log";
import { zonedToUtc } from "@/lib/slots";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";

const id = z.uuid(), done = () => revalidatePath("/admin", "layout");
export async function finish(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "appointment.finish", async (s) => {
    const d = parse(z.object({ id, result: z.enum(["completed", "no_show", "notes"]), outcome: z.string().trim().max(5000).optional() }), f);
    const a = await one<{ lead_id: string | null; status: string }>("update appointments set status = case when $2 = 'notes' then status else $2 end, outcome = coalesce(nullif($3,''), outcome) where id = $1 and status in ('confirmed','completed','no_show') returning lead_id, status", [d.id, d.result, d.outcome ?? ""]);
    if (!a) throw new Problem("Only a confirmed meeting can be closed");
    if (a.lead_id) {
      if (d.outcome) await query("insert into lead_notes (lead_id, author_id, body, kind) values ($1,$2,$3,'meeting')", [a.lead_id, s.userId, d.outcome]);
      if (d.result === "completed") await moveStage(a.lead_id, "consultation_completed", actor(s), { onlyForward: true });
    }
    await audit(actor(s), `appointment.${d.result}`, "appointment", d.id); done();
    return "Saved";
  });
}
export async function cancelAppt(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "appointment.cancel", async (s) => { if (!(await cancelBooking({ id: parse(z.object({ id }), f).id }, actor(s)))) throw new Problem("This meeting can't be cancelled"); done(); return "Cancelled, and the visitor has been told."; });
}
/** For corporate and unpaid requests: agree a time by email, then record it here. */
export async function scheduleRequest(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "appointment.schedule", async (s) => {
    const d = parse(z.object({ id, date: z.iso.date("Choose a date"), time: z.string().regex(/^\d\d:\d\d$/, "Choose a time"), minutes: z.coerce.number().int().min(15).max(480), meeting_url: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Use a full https link" })]).optional() }), f);
    const start = zonedToUtc(d.date, d.time, "Asia/Kolkata"), end = new Date(start.getTime() + d.minutes * 60_000);
    if (start < new Date()) throw new Problem("That time has passed", { date: "Choose a future time" });
    try {
      const a = await one("update appointments set starts_at = $2, ends_at = $3, meeting_url = coalesce(nullif($4,''), meeting_url), status = 'pending_payment', hold_expires_at = now() + interval '5 minutes' where id = $1 and status = 'requested' returning id", [d.id, start, end, d.meeting_url ?? ""]);
      if (!a || !(await confirm(d.id))) throw new Problem("This request has already been handled");
    } catch (e) { if (e instanceof SlotTaken || (e as { code?: string }).code === "23P01") throw new Problem("You already have a meeting at that time"); throw e; }
    await audit(actor(s), "appointment.schedule", "appointment", d.id); done();
    return "Confirmed. The visitor gets an invitation.";
  });
}
export async function addBlock(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "block.add", async () => {
    const d = parse(z.object({ from_date: z.iso.date("Choose a date"), from_time: z.string().regex(/^\d\d:\d\d$/), to_date: z.iso.date("Choose a date"), to_time: z.string().regex(/^\d\d:\d\d$/), reason: z.string().trim().max(120).optional() }), f);
    const a = zonedToUtc(d.from_date, d.from_time, "Asia/Kolkata"), b = zonedToUtc(d.to_date, d.to_time, "Asia/Kolkata");
    if (b <= a) throw new Problem("The end has to be after the start", { to_date: "Choose a later time" });
    await query("insert into availability_blocks (starts_at, ends_at, reason) values ($1,$2,$3)", [a, b, d.reason ?? ""]);
    const clash = await one<{ n: number }>("select count(*)::int as n from appointments where status = 'confirmed' and starts_at < $2 and ends_at > $1", [a, b]); done();
    return clash?.n ? `Blocked. ${clash.n} meeting${clash.n === 1 ? " is" : "s are"} already booked in that time.` : "Blocked. Nobody can book this time.";
  });
}
export async function removeBlock(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "block.remove", async () => { await query("delete from availability_blocks where id = $1", [parse(z.object({ id }), f).id]); done(); return "Removed"; });
}
