"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ONBOARDING_IDS } from "@/lib/onboarding";
import { one, query, withUser, json } from "@/server/db";
import { audit, notify } from "@/server/log";
import { allow } from "@/server/ratelimit";
import { saveFile } from "@/server/storage";
import { type ActionState, client, parse, Problem } from "@/server/admin/action";
const id = z.uuid();
/** A password in a form is a risk for everyone, so the form refuses the obvious cases. */
const SECRET = /\b(password|passcode|pwd|otp)\b\s*(is|[:=-])\s*\S+/i;

export async function saveOnboarding(_: ActionState, f: FormData): Promise<ActionState> {
  return client("portal.onboarding", async (s) => {
    const company = parse(z.object({ company: id }), f).company, data: Record<string, string> = {}, errors: Record<string, string> = {}, submit = f.get("do") === "submit";
    for (const k of ONBOARDING_IDS) { const v = String(f.get(k) ?? "").trim().slice(0, 4000); data[k] = v; if (SECRET.test(v)) errors[k] = "This looks like a password. Please remove it and invite us as a user instead."; }
    if (submit) for (const k of ["legal_name", "objectives", "stakeholders"]) if (!data[k]) errors[k] = "We need this one before we start";
    if (Object.keys(errors).length) throw new Problem(Object.values(errors).some((e) => e.startsWith("This looks")) ? "Please remove the password before saving. Nothing was stored." : "A few answers are still needed", errors);
    const ok = await withUser(s.userId, (t) => one<{ customer_id: string }>("insert into onboarding_submissions (customer_id, data, submitted_at) select $1, $2, $3 where app.is_member($1) on conflict (customer_id) do update set data = excluded.data, submitted_at = coalesce(excluded.submitted_at, onboarding_submissions.submitted_at) returning customer_id", [company, json(data), submit ? new Date() : null], t));
    if (!ok) throw new Problem("This form isn't available");
    if (submit) { const c = await one<{ name: string }>("select name from customers where id = $1", [company]); await audit({ id: s.userId, label: s.name }, "onboarding.submit", "customer", company); await notify("customer", `${c?.name} sent the onboarding form`, "", `/admin/customers/${company}`); }
    revalidatePath("/portal", "layout"); return submit ? "Thank you. We have everything we need to begin." : "Saved. You can come back to it any time.";
  });
}
export async function setTask(_: ActionState, f: FormData): Promise<ActionState> {
  return client("portal.task", async (s) => { const d = parse(z.object({ id, status: z.enum(["todo", "done"]) }), f), r = await withUser(s.userId, (t) => one<{ title: string }>("update project_tasks set status = $2 where id = $1 returning title", [d.id, d.status], t)); if (!r) throw new Problem("This task can't be changed"); if (d.status === "done") await notify("customer", `Client finished: ${r.title}`, "", "/admin/projects"); revalidatePath("/portal", "layout"); return "Saved"; });
}
export async function uploadFile(_: ActionState, f: FormData): Promise<ActionState> {
  return client("portal.upload", async (s) => {
    const company = parse(z.object({ company: id }), { company: f.get("company") }).company, file = f.get("file"), title = String(f.get("title") ?? "").trim().slice(0, 120); if (!(file instanceof File) || !file.size) throw new Problem("Choose a file");
    if (!(await allow("portal-upload", new Headers(), 30, 3600, s.userId))) throw new Problem("That's a lot of files at once. Please try again in an hour.");
    const c = await withUser(s.userId, (t) => one<{ name: string }>("select name from customers where id = $1", [company], t)); if (!c) throw new Problem("This company isn't available");
    const x = await saveFile(file, "documents"); await query("insert into documents (customer_id, kind, title, filename, mime, size_bytes, storage_key, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7,$8)", [company, f.get("brand") === "on" ? "brand" : "document", title || x.filename, x.filename, x.mime, x.size, x.key, s.userId]);
    await audit({ id: s.userId, label: s.name }, "document.upload", "customer", company, { title: title || x.filename }); await notify("customer", `${c.name} uploaded a file`, title || x.filename, `/admin/customers/${company}`); revalidatePath("/portal/documents"); return "Uploaded";
  });
}
export async function openTicket(_: ActionState, f: FormData): Promise<ActionState> {
  return client("portal.ticket", async (s) => {
    const d = parse(z.object({ company: id, subject: z.string().trim().min(4, "Give it a short title").max(160), body: z.string().trim().min(10, "Tell us a little more").max(5000) }), f); if (SECRET.test(d.body)) throw new Problem("Please don't send passwords", { body: "This looks like a password. Remove it and invite us as a user instead." });
    if (!(await allow("portal-ticket", new Headers(), 20, 3600, s.userId))) throw new Problem("Please wait a little before opening another request.");
    const t = await withUser(s.userId, async (q) => { const r = await one<{ id: string; ref: string }>("insert into support_tickets (customer_id, opened_by, subject) values ($1,$2,$3) returning id, ref", [d.company, s.userId, d.subject], q); if (r) await q.query("insert into ticket_messages (ticket_id, author_id, author_label, body) values ($1,$2,$3,$4)", [r.id, s.userId, s.name, d.body]); return r; });
    await notify("customer", `Support request ${t!.ref}`, d.subject, `/admin/tickets/${t!.id}`); revalidatePath("/portal/support"); redirect(`/portal/support/${t!.id}`);
  });
}
export async function replyToTicket(_: ActionState, f: FormData): Promise<ActionState> {
  return client("portal.reply", async (s) => {
    const d = parse(z.object({ id, body: z.string().trim().min(2, "Write a reply").max(5000) }), f); if (SECRET.test(d.body)) throw new Problem("Please don't send passwords", { body: "This looks like a password. Remove it and invite us as a user instead." });
    const t = await withUser(s.userId, async (q) => { const r = await one<{ ref: string }>("select ref from support_tickets where id = $1", [d.id], q); if (r) await q.query("insert into ticket_messages (ticket_id, author_id, author_label, body) values ($1,$2,$3,$4)", [d.id, s.userId, s.name, d.body]); return r; }); if (!t) throw new Problem("This request isn't available");
    await query("update support_tickets set status = 'open' where id = $1", [d.id]); await notify("customer", `Reply on ${t.ref}`, d.body.slice(0, 120), `/admin/tickets/${d.id}`); revalidatePath("/portal/support", "layout"); return "Sent";
  });
}
