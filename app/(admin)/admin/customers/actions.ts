"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actor } from "@/server/auth";
import { inviteClient } from "@/server/customers";
import { one, query } from "@/server/db";
import { audit } from "@/server/log";
import { removeStored, saveFile } from "@/server/storage";
import { sendEmail } from "@/server/messaging";
import { baseUrl } from "@/lib/site";
import { ymd } from "@/lib/format";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";

const id = z.uuid(), day = z.union([z.literal(""), z.iso.date()]).optional().transform((s) => s || null), done = () => revalidatePath("/admin", "layout");
export async function updateCustomer(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "customer.update", async (s) => {
    const d = parse(z.object({ id, name: z.string().trim().min(2, "Enter a name").max(120), email: z.union([z.literal(""), z.email("Enter a valid email address")]).transform((x) => x.toLowerCase() || null), phone: z.string().trim().max(20).transform((x) => x || null), gstin: z.string().trim().toUpperCase().regex(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$/, "A GSTIN has 15 characters").transform((x) => x || null), billing_address: z.string().trim().max(500).transform((x) => x || null), status: z.enum(["onboarding", "active", "paused", "churned"]) }), f);
    await query("update customers set name=$2, email=$3, phone=$4, gstin=$5, billing_address=$6, status=$7 where id=$1", [d.id, d.name, d.email, d.phone, d.gstin, d.billing_address, d.status]); await audit(actor(s), "customer.update", "customer", d.id); done();
    return "Saved";
  });
}
export async function invite(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "customer.invite", async (s) => {
    const d = parse(z.object({ id, email: z.email("Enter a valid email address"), name: z.string().trim().min(2, "Enter their name").max(80) }), f);
    let r; try { r = await inviteClient(d.id, d.email, d.name, actor(s)); } catch (e) { throw new Problem(e instanceof Error ? e.message : "Couldn't invite"); }
    done(); return r.setupUrl ? `Invitation prepared. Their link, valid for 72 hours: ${baseUrl()}${r.setupUrl}` : "Invitation sent by email. They choose their own password.";
  });
}
export async function removeAccess(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "customer.revoke", async (s) => { const d = parse(z.object({ id, user: id }), f); await query("delete from customer_users where customer_id = $1 and user_id = $2", [d.id, d.user]); await audit(actor(s), "customer.revoke", "customer", d.id, { user: d.user }); done(); return "Access removed"; });
}
export async function uploadDoc(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "document.upload", async (s) => {
    const file = f.get("file"); if (!(file instanceof File) || !file.size) throw new Problem("Choose a file");
    const d = parse(z.object({ id, title: z.string().trim().max(120).optional(), kind: z.enum(["document", "report", "contract", "brand"]), internal: z.string().optional() }), { id: f.get("id"), title: f.get("title") ?? "", kind: f.get("kind"), internal: f.get("internal") ?? "" });
    const x = await saveFile(file, "documents");
    await query("insert into documents (customer_id, kind, title, filename, mime, size_bytes, storage_key, is_internal, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [d.id, d.kind, d.title || x.filename, x.filename, x.mime, x.size, x.key, d.internal === "on", s.userId]); await audit(actor(s), "document.upload", "customer", d.id, { title: d.title || x.filename }); done();
    return d.internal === "on" ? "Uploaded. Only the team can see it." : "Uploaded. The client can see it in their portal.";
  });
}
export async function deleteDoc(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "document.delete", async (s) => { const r = await one<{ storage_key: string; customer_id: string; title: string }>("delete from documents where id = $1 returning storage_key, customer_id, title", [parse(z.object({ id }), f).id]); if (r) { await removeStored(r.storage_key); await audit(actor(s), "document.delete", "customer", r.customer_id, { title: r.title }); } done(); return "Deleted"; });
}
export async function addMeeting(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "customer.meeting", async () => { const d = parse(z.object({ id, appointment: id }), f); await query("update appointments set customer_id = $1 where id = $2 and lead_id = (select lead_id from customers where id = $1)", [d.id, d.appointment]); done(); return "Shown in their portal"; });
}
export async function addProject(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "project.add", async (s) => { const d = parse(z.object({ id, name: z.string().trim().min(2, "Name the project").max(120) }), f), p = (await one<{ id: string }>("insert into projects (customer_id, name, status, starts_on) values ($1,$2,'active',$3) returning id", [d.id, d.name, ymd(new Date())]))!; await audit(actor(s), "project.create", "project", p.id); done(); redirect(`/admin/projects/${p.id}`); });
}
export async function updateProject(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "project.update", async (s) => { const d = parse(z.object({ id, name: z.string().trim().min(2, "Name the project").max(120), summary: z.string().trim().max(3000), status: z.enum(["planned", "active", "on_hold", "completed"]), starts_on: day, due_on: day }), f); await query("update projects set name=$2, summary=$3, status=$4, starts_on=$5, due_on=$6 where id=$1", [d.id, d.name, d.summary, d.status, d.starts_on, d.due_on]); await audit(actor(s), "project.update", "project", d.id); done(); return "Saved"; });
}
export async function addMilestone(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "milestone.add", async () => { const d = parse(z.object({ id, title: z.string().trim().min(2, "Name the milestone").max(160), due_on: day }), f); await query("insert into project_milestones (project_id, title, due_on, position) values ($1,$2,$3,(select coalesce(max(position),0)+1 from project_milestones where project_id = $1))", [d.id, d.title, d.due_on]); done(); return "Added"; });
}
export async function changeMilestone(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "milestone.change", async () => { const d = parse(z.object({ id, do: z.enum(["done", "undo", "delete"]) }), f); await query(d.do === "delete" ? "delete from project_milestones where id = $1" : `update project_milestones set completed_at = ${d.do === "done" ? "now()" : "null"} where id = $1`, [d.id]); done(); return "Saved"; });
}
export async function addProjectTask(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "project_task.add", async () => { const d = parse(z.object({ id, title: z.string().trim().min(2, "Name the task").max(200), who: z.enum(["team", "client", "internal"]), due_on: day }), f); await query("insert into project_tasks (project_id, title, owner, is_internal, due_on) values ($1,$2,$3,$4,$5)", [d.id, d.title, d.who === "client" ? "client" : "team", d.who === "internal", d.due_on]); done(); return "Added"; });
}
export async function changeProjectTask(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "project_task.change", async () => { const d = parse(z.object({ id, do: z.enum(["todo", "doing", "done", "delete"]) }), f); if (d.do === "delete") await query("delete from project_tasks where id = $1", [d.id]); else await query("update project_tasks set status = $2 where id = $1", [d.id, d.do]); done(); return "Saved"; });
}
export async function replyTicket(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "ticket.reply", async (s) => {
    const d = parse(z.object({ id, body: z.string().trim().max(5000), status: z.enum(["open", "waiting", "resolved"]), internal: z.string().optional() }), f), internal = d.internal === "on";
    const t = await one<{ ref: string; subject: string; status: string; customer_id: string; email: string | null; name: string | null; cemail: string | null; cname: string }>("select t.ref, t.subject, t.status, t.customer_id, u.email, u.full_name as name, c.email as cemail, c.name as cname from support_tickets t join customers c on c.id = t.customer_id left join users u on u.id = t.opened_by where t.id = $1", [d.id]);
    if (!t) throw new Problem("This ticket no longer exists"); if (!d.body && d.status === t.status) throw new Problem("Write a reply or change the status", { body: "Write a reply" });
    if (d.body) await query("insert into ticket_messages (ticket_id, author_id, author_label, body, is_internal) values ($1,$2,$3,$4,$5)", [d.id, s.userId, s.name, d.body, internal]);
    await query("update support_tickets set status = $2 where id = $1", [d.id, d.status]);
    const to = t.email ?? t.cemail; if (d.body && !internal && to) await sendEmail({ key: "ticket_reply", to, customerId: t.customer_id, vars: { first_name: (t.name ?? t.cname).split(" ")[0], ticket_ref: t.ref, ticket_subject: t.subject, ticket_url: `${baseUrl()}/portal/support/${d.id}` } });
    done(); return d.body ? (internal ? "Internal note added" : "Reply posted") : "Status changed";
  });
}
