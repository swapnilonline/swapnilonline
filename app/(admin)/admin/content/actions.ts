"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { actor } from "@/server/auth";
import { json, one, query } from "@/server/db";
import { audit } from "@/server/log";
import { saveSetting } from "@/server/settings";
import { syncKnowledge } from "@/server/knowledge";
import { CONTENT, FieldProblem, fromForm, refreshSite, toDb } from "@/server/admin/content-types";
import { type ActionState, Problem, staff } from "@/server/admin/action";
const UUID = /^[0-9a-f-]{36}$/;
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

/** The assistant's facts and the booking fee follow the live pages, so one change is enough. */
const synced = async (type: string) => {
  if (type === "packages" || type === "services") await syncKnowledge();
  const fee = type === "packages" ? await one<{ price: number }>("select price from pricing_packages where slug = 'strategy-consultation' and status = 'published'") : null;
  if (fee) await saveSetting("booking", { strategy_fee: fee.price }, null);
};

/** Saves, publishes or takes down one item. Publishing needs its own permission and passes the checks for that type. */
export async function saveContent(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("content.write", "content.save", async (s) => {
    const type = String(f.get("type")), t = Object.hasOwn(CONTENT, type) ? CONTENT[type] : null, id = String(f.get("id") ?? ""), what = String(f.get("do") ?? "save");
    if (!t) throw new Problem("Unknown content type");
    const cur = UUID.test(id) ? await one<Record<string, unknown>>(`select * from ${t.table} where id = $1`, [id]) : null;
    if (id && !cur) throw new Problem("This item no longer exists");
    if (cur?.status === "published" && !s.permissions.has("content.approve")) throw new Problem("This is live. Only the owner or an admin can change it.");
    if (what === "unpublish") { if (!cur) throw new Problem("Save it first"); await query(`update ${t.table} set status = 'draft' where id = $1`, [id]); await audit(actor(s), "content.unpublish", type, id); await synced(type); refreshSite(); return "Taken off the site"; }

    const v: Record<string, unknown> = {}, nested: Record<string, unknown> = {};
    try { for (const x of t.fields) if (x.nested) nested[x.key] = fromForm(x, f); else v[x.key] = toDb(x, fromForm(x, f)); } catch (e) { if (e instanceof FieldProblem) throw new Problem(e.message, { [e.field]: e.message }); throw e; }
    if (t.fields.some((x) => x.nested)) v.content = json({ ...(cur?.content as object | undefined), ...nested });
    if (t.slug) {
      const slug = slugify(String(f.get("slug") || f.get(t.titleKey)));
      if (!slug) throw new Problem("Enter a web address", { slug: "Use letters and numbers" });
      if (cur?.status === "published" && slug !== cur.slug) throw new Problem("The address of a live page can't change, because links to it would break. Take it off the site first.", { slug: "Locked while it's live" });
      v.slug = slug;
    }
    const publish = what === "publish" || cur?.status === "published";
    if (publish) {
      if (!s.permissions.has("content.approve")) throw new Problem("Only the owner or an admin can publish. Your draft isn't saved yet: press Save draft.");
      const text = [...f].filter(([k]) => !["verification_notes", "approval_note"].includes(k)).map(([, x]) => (typeof x === "string" ? x : "")).join("\n");
      if (/\[(?:PLACEHOLDER|CONFIRM|DRAFT|YEAR)|lorem ipsum|\bTBC\b/i.test(text)) throw new Problem("Replace the placeholder text before publishing. Nothing was saved.");
      if (t.gateText && what === "publish" && f.get("confirmed") !== "on") throw new Problem("Tick the confirmation before publishing", { confirmed: "Please confirm this first" });
      if (type === "case-studies" && !String(f.get("verification_notes") ?? "").trim()) throw new Problem("Write down where the evidence is", { verification_notes: "Needed before publishing" });
      if (type === "articles" && !v.published_on) v.published_on = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
      v.status = "published"; if (["permission", "facts"].includes(t.gate) && t.table !== "career_milestones" && !cur?.approved_at) v.approved_at = new Date(); if (type === "case-studies" && !cur?.approved_by) v.approved_by = s.userId;
    }
    const keys = Object.keys(v), vals = keys.map((k) => v[k]);
    const row = cur ? await one<{ id: string }>(`update ${t.table} set ${keys.map((k, n) => `${k} = $${n + 2}`).join(", ")} where id = $1 returning id`, [id, ...vals]) : await one<{ id: string }>(`insert into ${t.table} (${keys.join(", ")}) values (${keys.map((_, n) => `$${n + 1}`).join(", ")}) returning id`, vals);
    await audit(actor(s), what === "publish" ? "content.publish" : cur ? "content.update" : "content.create", type, row!.id, { title: String(f.get(t.titleKey)).slice(0, 120) });
    if (publish) { await synced(type); refreshSite(); } revalidatePath("/admin/content", "layout");
    if (!cur) redirect(`/admin/content/${type}/${row!.id}?saved=${publish ? "live" : "draft"}`);
    return publish ? "Saved and live on the site" : "Draft saved";
  });
}
export async function deleteContent(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("content.approve", "content.delete", async (s) => {
    const type = String(f.get("type")), id = String(f.get("id")), t = Object.hasOwn(CONTENT, type) ? CONTENT[type] : null; if (!t || !UUID.test(id)) throw new Problem("Unknown item");
    if (!(await query(`delete from ${t.table} where id = $1 and status = 'draft' returning id`, [id])).length) throw new Problem("Take it off the site before deleting it");
    await audit(actor(s), "content.delete", type, id); revalidatePath("/admin/content", "layout"); redirect(`/admin/content/${type}`);
  });
}
