"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SITE_DEFAULTS } from "@/content/platform/site-copy";
import { DEFAULT_RULES, DIMENSIONS, type ScoringRules } from "@/lib/lead-scoring";
import { baseUrl } from "@/lib/site";
import { actor, authAdapter, type Role } from "@/server/auth";
import { one, query } from "@/server/db";
import { audit } from "@/server/log";
import { rescoreLead } from "@/server/leads";
import { sendEmail } from "@/server/messaging";
import { readSetting, saveSetting, type SettingKey, type Settings } from "@/server/settings";
import { eraseLeads } from "@/server/privacy";
import { syncKnowledge } from "@/server/knowledge";
import { refreshSite } from "@/server/admin/content-types";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";
const id = z.uuid(), int = (a: number, b: number, what: string) => z.string().trim().min(1, `Enter ${what}`).transform(Number).pipe(z.number(`Enter ${what}`).int(`Use a whole number for ${what}`).min(a, `${what}: at least ${a}`).max(b, `${what}: at most ${b}`)), time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time such as 09:00"), money = z.string().trim().min(1, "Enter an amount").transform(Number).pipe(z.number("Enter an amount").min(0).max(1e9));
async function store<K extends SettingKey>(key: K, v: Partial<Settings[K]>, s: { userId: string; name: string }) { await saveSetting(key, v, s.userId); await audit({ id: s.userId, label: s.name }, "settings.update", "setting", key); refreshSite(); }

export async function saveSite(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.site", async (s) => {
    const v: Record<string, unknown> = {};
    for (const k of Object.keys(SITE_DEFAULTS)) { const x = String(f.get(k) ?? "").trim().slice(0, 600); v[k] = k === "trust" ? x.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 6) : x; }
    for (const k of ["linkedin", "youtube", "instagram", "trustpilot", "intro_video_url"]) if (v[k] && !/^https:\/\/\S+$/.test(v[k] as string)) throw new Problem("Links start with https://", { [k]: "Use a full https link" });
    if (!/^(\/[\w./-]+|\/media\/[0-9a-f-]{36})$/.test(v.hero_image as string)) throw new Problem("The portrait needs an address on this site", { hero_image: "For example /swapnil-portrait.jpg or /media/…" });
    if (!/^\d{10,15}$/.test(v.whatsapp as string)) throw new Problem("Check the WhatsApp number", { whatsapp: "Digits only, with the country code" });
    if (!z.email().safeParse(v.contact_email).success) throw new Problem("Check the email address", { contact_email: "Enter a valid email address" });
    for (const k of ["hero_title", "hero_body", "hero_primary", "company_legal"]) if (!v[k]) throw new Problem("This can't be empty", { [k]: "Fill this in" });
    await store("site", v as Partial<Settings["site"]>, s); return "Saved. The site shows it now.";
  });
}
export async function saveBooking(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.booking", async (s) => {
    const hours: Record<string, [string, string][]> = {};
    for (let d = 0; d < 7; d++) {
      const raw = String(f.get(`day${d}`) ?? "").trim(); if (!raw) continue;
      const spans = raw.split(",").map((x) => x.trim().match(/^((?:[01]\d|2[0-3]):[0-5]\d)\s*(?:-|to)\s*((?:[01]\d|2[0-3]):[0-5]\d)$/));
      if (spans.some((m) => !m || m[1] >= m[2])) throw new Problem("Check the working hours", { [`day${d}`]: "Write it like 11:00-13:00, 15:00-18:00" });
      hours[d] = spans.map((m) => [m![1], m![2]] as [string, string]).sort((a, b) => a[0].localeCompare(b[0])); if (hours[d].some((h, i) => i && h[0] < hours[d][i - 1][1])) throw new Problem("Two periods overlap", { [`day${d}`]: "These periods overlap" });
    }
    const d = parse(z.object({ discovery_minutes: int(10, 120, "Discovery call minutes"), strategy_minutes: int(15, 240, "Consultation minutes"), strategy_fee: money, charge_gst: z.string().optional(), meeting_url: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Use a full https link" })]), hold_minutes: int(10, 240, "Payment window"), bufferMinutes: int(0, 120, "Gap between meetings"), minNoticeHours: int(0, 240, "Notice"), horizonDays: int(1, 120, "Days ahead"), stepMinutes: int(10, 120, "Slot spacing") }), f);
    const cur = await readSetting("booking"), { bufferMinutes, minNoticeHours, horizonDays, stepMinutes, ...rest } = d;
    await store("booking", { ...rest, charge_gst: d.charge_gst === "on", availability: { ...cur.availability, hours, bufferMinutes, minNoticeHours, horizonDays, stepMinutes } }, s);
    await query("update pricing_packages set price = $1 where kind = 'consultation' and slug = 'strategy-consultation'", [d.strategy_fee]); refreshSite(); return "Saved. New bookings follow these rules.";
  });
}
export async function saveMessaging(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.messaging", async (s) => {
    const d = parse(z.object({ sendFrom: time, sendTo: time, maxPerWeek: int(1, 7, "Messages a week"), minHoursBetween: int(1, 168, "Hours between messages"), marketing_enabled: z.string().optional(), whatsapp_marketing_enabled: z.string().optional(), approve_marketing: z.string().optional() }), f);
    if (d.sendTo <= d.sendFrom) throw new Problem("The end time has to be later", { sendTo: "Choose a later time" });
    await store("messaging", { ...d, marketing_enabled: d.marketing_enabled === "on", whatsapp_marketing_enabled: d.whatsapp_marketing_enabled === "on", approve_marketing: d.approve_marketing === "on" }, s); return "Saved";
  });
}
export async function saveScoring(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.scoring", async (s) => {
    const errors: Record<string, string> = {}, read = (path: string, max: number) => { const n = Number(f.get(path)); if (!Number.isInteger(n) || n < 0 || n > max) errors[path] = `0 to ${max}`; return n; };
    const group = (p: string, o: Record<string, number>, max: number) => Object.fromEntries(Object.keys(o).map((k) => [k, read(`${p}.${k}`, max)])), m = Object.fromEntries(DIMENSIONS.map((d) => [d.id, d.max])) as Record<string, number>, D = DEFAULT_RULES;
    const r = { version: `admin-${Date.now()}`, budget: group("budget", D.budget, m.budget), authority: group("authority", D.authority, m.authority), requirement: group("requirement", D.requirement, m.requirement), urgency: group("urgency", D.urgency, m.urgency), fit: { turnover: group("fit.turnover", D.fit.turnover, m.fit), industry: group("fit.industry", D.fit.industry, m.fit) }, engagement: group("engagement", D.engagement, m.engagement), bands: group("bands", D.bands, 100) } as ScoringRules;
    if (Object.keys(errors).length) throw new Problem("Some points are outside the allowed range", errors);
    if (!(r.bands.high_priority > r.bands.qualified && r.bands.qualified > r.bands.nurture)) throw new Problem("The bands must go down in order: high priority, qualified, nurture");
    await store("lead_scoring", r, s);
    const open = await query<{ id: string }>("select id from leads where deleted_at is null and not score_is_manual and stage not in ('won','lost') order by created_at desc limit 500"); for (const l of open) await rescoreLead(l.id);
    return `Saved. ${open.length} open ${open.length === 1 ? "lead was" : "leads were"} scored again.`;
  });
}
export async function saveGoals(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.goals", async (s) => {
    const d = parse(z.object({ mrr_target: money, gst_rate: z.string().trim().min(1, "Enter a rate").transform(Number).pipe(z.number("Enter a rate").min(0).max(50)), due_days: int(0, 120, "Days to pay"), terms: z.string().trim().max(1000), composition: z.string().transform((v, c) => { try { return JSON.parse(v); } catch { c.addIssue("Bad list"); return z.NEVER; } }).pipe(z.array(z.object({ label: z.string().trim().min(2, "Name every row"), category: z.enum(["consulting", "automation", "care", "other"]), count: z.coerce.number().int().min(0).max(1000), amount: z.coerce.number().min(0).max(1e8) })).max(8)) }), f);
    await store("goals", { mrr_target: d.mrr_target, composition: d.composition }, s); await store("billing", { gst_rate: d.gst_rate, due_days: d.due_days, terms: d.terms }, s); const sum = d.composition.reduce((a, c) => a + c.count * c.amount, 0);
    return sum === d.mrr_target ? "Saved" : `Saved. The mix adds up to ₹${sum.toLocaleString("en-IN")}, and the target is ₹${d.mrr_target.toLocaleString("en-IN")}.`;
  });
}
export async function saveAssistant(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "settings.assistant", async (s) => { await store("assistant", { enabled: f.get("enabled") === "on", greeting: String(f.get("greeting") ?? "").trim().slice(0, 500) }, s); return "Saved"; });
}
export async function saveKnowledge(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "knowledge.save", async (s) => {
    const d = parse(z.object({ id: z.union([z.literal(""), id]), title: z.string().trim().min(5, "Write it as a question or topic").max(200), body: z.string().trim().min(20, "Write the answer").max(4000), href: z.union([z.literal(""), z.string().regex(/^\/[\w/-]*$/, "Use a page on this site, such as /pricing")]).transform((x) => x || null), approved: z.string().optional(), do: z.enum(["save", "delete"]).default("save") }), f.get("do") === "delete" ? { ...Object.fromEntries(f), title: "delete", body: "delete this knowledge entry" } : f);
    const auto = d.id && await one("select 1 from knowledge_base where id = $1 and (key like 'price:%' or key like 'service:%' or key = 'pricing:summary')", [d.id]); if (auto) throw new Problem("This entry follows your packages and service pages. Change those instead.");
    if (d.do === "delete") await query("delete from knowledge_base where id = $1", [d.id]);
    else if (d.id) await query("update knowledge_base set title=$2, body=$3, href=$4, approved=$5 where id=$1", [d.id, d.title, d.body, d.href, d.approved === "on"]); else await query("insert into knowledge_base (title, body, href, approved, source) values ($1,$2,$3,$4,'admin')", [d.title, d.body, d.href, d.approved === "on"]);
    await audit(actor(s), `knowledge.${d.do}`, "knowledge", d.id || null, { title: d.title }); revalidatePath("/admin/settings", "layout"); return d.do === "delete" ? "Deleted" : d.approved === "on" ? "Saved. The assistant can use it now." : "Saved as a draft. The assistant won't use it yet.";
  });
}
export async function refreshKnowledge(_: ActionState): Promise<ActionState> { return staff("settings.write", "knowledge.sync", async () => { await syncKnowledge(); revalidatePath("/admin/settings", "layout"); return "Prices and services are up to date"; }); }

/** Only an owner may create, change or remove an owner or an admin. */
const senior = (r: string) => r === "owner" || r === "admin";
export async function inviteStaff(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "team.invite", async (s) => {
    const d = parse(z.object({ email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")), name: z.string().trim().min(2, "Enter their name").max(80), role: z.enum(["owner", "admin", "sales", "editor"]) }), f);
    if (senior(d.role) && s.role !== "owner") throw new Problem("Only the owner can add an owner or an admin", { role: "Choose Sales or Editor" });
    if (await one("select 1 from users where email = $1", [d.email])) throw new Problem("Someone with that email already has an account", { email: "Already in use" });
    const a = authAdapter(); if (!a) throw new Problem("Sign-in isn't configured"); const inv = await a.invite(d.email);
    await query("insert into users (id, email, full_name, role_id, status) values ($1,$2,$3,$4,'active')", [inv.userId, d.email, d.name, d.role]); await audit(actor(s), "team.invite", "user", inv.userId, { role: d.role });
    const r = inv.setupUrl ? await sendEmail({ key: "team_invite", to: d.email, vars: { first_name: d.name.split(" ")[0], setup_url: `${baseUrl()}${inv.setupUrl}` } }) : null; revalidatePath("/admin/settings", "layout");
    return r?.status === "sent" ? "Invitation sent" : `Email is off, so pass this on yourself. It works for 72 hours: ${baseUrl()}${inv.setupUrl}`;
  });
}
export async function changeStaff(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "team.change", async (s) => {
    const d = parse(z.object({ id, role: z.enum(["owner", "admin", "sales", "editor"]), status: z.enum(["active", "disabled"]) }), f), u = await one<{ role_id: Role; status: string }>("select role_id, status from users where id = $1 and role_id <> 'client'", [d.id]);
    if (!u) throw new Problem("This person no longer has an account"); if (d.id === s.userId) throw new Problem("You can't change your own role or access");
    if ((senior(u.role_id) || senior(d.role)) && s.role !== "owner") throw new Problem("Only the owner can change an owner or an admin");
    await query("update users set role_id = $2, status = $3 where id = $1", [d.id, d.role, d.status]); if (d.status === "disabled" && u.status !== "disabled") await authAdapter()?.revokeAll(d.id);
    await audit(actor(s), "team.change", "user", d.id, { role: d.role, status: d.status }); revalidatePath("/admin/settings", "layout"); return d.status === "disabled" ? "Access removed" : "Saved";
  });
}
export async function handleRequest(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "privacy.handle", async (s) => {
    const d = parse(z.object({ id, do: z.enum(["erase", "complete", "reject"]) }), f), r = await one<{ type: string; email: string; status: string }>("select type, email, status from data_requests where id = $1", [d.id]);
    if (!r || ["completed", "rejected"].includes(r.status)) throw new Problem("This request has already been closed"); if (d.do !== "reject" && r.status !== "identity_verified") throw new Problem("Wait until the person confirms their email address");
    let out = "Closed";
    if (d.do === "erase") { if (r.type !== "deletion") throw new Problem("This person didn't ask for deletion"); const x = await eraseLeads({ email: r.email }, actor(s)); if (x.isCustomer) throw new Problem("This person is a customer. Invoices and contracts must be kept for tax, so decide by hand what can be deleted, then mark it as done."); out = `Erased ${x.erased} ${x.erased === 1 ? "record" : "records"}. The address stays on the block list so nobody contacts them.`; }
    await query("update data_requests set status = $2, resolved_at = now(), details = case when $3 then '' else details end where id = $1", [d.id, d.do === "reject" ? "rejected" : "completed", d.do === "erase"]); await audit(actor(s), `privacy.${d.do}`, "data_request", d.id); revalidatePath("/admin", "layout"); return out;
  });
}
export async function eraseOld(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("settings.write", "privacy.retention", async (s) => { const i = parse(z.object({ id }), f).id, { dueForReview } = await import("@/server/privacy"); if (!(await dueForReview()).some((l) => l.id === i)) throw new Problem("This enquiry isn't due for review"); const x = await eraseLeads({ id: i }, actor(s)); if (x.isCustomer) throw new Problem("This person is a customer"); revalidatePath("/admin", "layout"); return "Erased"; });
}
