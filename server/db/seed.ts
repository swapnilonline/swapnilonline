import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DEFINITIONS } from "@/lib/assessment";
import { SERVICES } from "@/content/platform/services";
import { PACKAGES } from "@/content/platform/packages";
import { EMAIL_TEMPLATES, SEQUENCES, WHATSAPP_TEMPLATES } from "@/content/platform/messaging";
import { EDITORIAL_CATEGORIES, MILESTONES, RESOURCES } from "@/content/platform/resources";
import { defaultKnowledge } from "@/content/platform/knowledge";
import type { Db } from "./driver";

const j = JSON.stringify;

type Drafts = {
  caseStudies?: { slug: string; title: string; client_name: string; industry: string; challenge: string; objectives: string[]; insight: string; implementation: string[]; duration: string; before_after: unknown[]; metrics: unknown[]; service_slugs: string[]; verification_notes: string }[];
  portfolio?: string[];
  goals?: unknown;
};
/** Unconfirmed claims and internal targets stay out of the code, because the repository may be public. The file is optional. */
function privateDrafts(): Drafts {
  const file = join(process.cwd(), "db/private/drafts.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Drafts) : {};
}

/** Inserts starting content once. Never overwrites: anything edited in the admin stays as edited. */
export async function seed(d: Db, opts: { local: boolean }) {
  const { defaultArticles, defaultTestimonials } = await import("../content");

  // Questions mirror the code on every run, because answers refer to them.
  for (const def of Object.values(DEFINITIONS)) {
    let pos = 0;
    for (const q of def.sections.flatMap((s) => s.questions)) {
      await d.query(
        `insert into assessment_questions (id, kind, position, category, prompt, type, options) values ($1,$2,$3,$4,$5,$6,$7)
         on conflict (id) do update set kind=excluded.kind, position=excluded.position, category=excluded.category, prompt=excluded.prompt, type=excluded.type, options=excluded.options`,
        [q.id, def.kind, ++pos, q.category ?? null, q.prompt, q.type, j(q.options ?? [])]);
    }
  }

  const drafts = privateDrafts();
  if (drafts.goals) await d.query("insert into site_settings (key, value) values ('goals', $1) on conflict (key) do nothing", [j(drafts.goals)]);

  const marker = await d.query("select 1 from site_settings where key = 'seeded'");
  if (!marker.length) {
    await d.tx(async (t) => {
      for (const s of SERVICES) await t.query("insert into services (slug,title,short_title,outcome,summary,content,position,status) values ($1,$2,$3,$4,$5,$6,$7,'published') on conflict (slug) do nothing", [s.slug, s.title, s.short_title, s.outcome, s.summary, j(s.content), s.position]);
      for (const p of PACKAGES) await t.query("insert into pricing_packages (slug,kind,category,name,tagline,price,setup_fee,includes,limits,excludes,support,highlight,position,status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'published') on conflict (slug) do nothing", [p.slug, p.kind, p.category, p.name, p.tagline, p.price, p.setup_fee, j(p.includes), j(p.limits), j(p.excludes), p.support, p.highlight, p.position]);
      for (const c of EDITORIAL_CATEGORIES) await t.query("insert into categories (slug,name) values ($1,$2) on conflict (slug) do nothing", [c.slug, c.name]);
      for (const a of defaultArticles()) await t.query(
        "insert into articles (slug,title,description,body,category_id,keywords,related,lead_magnet,status,published_on) values ($1,$2,$3,$4,(select id from categories where slug=$5),$6,$7,$8,'published',$9) on conflict (slug) do nothing",
        [a.slug, a.title, a.description, a.body, a.category, a.keywords, a.related, a.lead_magnet, a.published_on]);
      for (const x of defaultTestimonials()) await t.query(
        "insert into testimonials (author,role,body,source,source_url,position,status,approved_at,approval_note) values ($1,$2,$3,$4,$5,$6,'published',now(),'Public Trustpilot review, quoted word for word with a link to the source.')",
        [x.author, x.role, x.body, x.source, x.source_url, x.position]);
      for (const c of drafts.caseStudies ?? []) await t.query(
        "insert into case_studies (slug,title,client_name,industry,challenge,objectives,insight,implementation,duration,before_after,metrics,service_slugs,verification_notes,status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'draft') on conflict (slug) do nothing",
        [c.slug, c.title, c.client_name, c.industry, c.challenge, j(c.objectives), c.insight, j(c.implementation), c.duration, j(c.before_after), j(c.metrics), c.service_slugs, c.verification_notes]);
      for (const [i, n] of (drafts.portfolio ?? []).entries()) await t.query(
        "insert into portfolio_projects (slug,title,client_name,summary,position,status) values ($1,$2,$2,'[PLACEHOLDER] Confirm permission to name this client, then describe the work.',$3,'draft') on conflict (slug) do nothing",
        [n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), n, i]);
      for (const m of MILESTONES) await t.query("insert into career_milestones (kind,year_label,title,body,position,status) values ($1,$2,$3,$4,$5,$6)", [m.kind, m.year_label, m.title, m.body, m.position, m.status]);
      for (const r of RESOURCES) await t.query("insert into resources (slug,title,description,kind,content,is_gated,position,status) values ($1,$2,$3,$4,$5,$6,$7,'published') on conflict (slug) do nothing", [r.slug, r.title, r.description, r.kind, j(r.content), r.is_gated, r.position]);
      for (const e of EMAIL_TEMPLATES) await t.query("insert into email_templates (key,name,category,subject,body) values ($1,$2,$3,$4,$5) on conflict (key) do nothing", [e.key, e.name, e.category, e.subject, e.body]);
      for (const w of WHATSAPP_TEMPLATES) await t.query("insert into whatsapp_templates (key,name,provider_name,category,body) values ($1,$2,$3,$4,$5) on conflict (key) do nothing", [w.key, w.name, w.provider_name, w.category, w.body]);
      for (const s of SEQUENCES) {
        const [row] = await t.query<{ id: string }>("insert into email_sequences (key,name,audience) values ($1,$2,$3) on conflict (key) do update set key=excluded.key returning id", [s.key, s.name, s.audience]);
        for (const [i, [day, tpl]] of s.steps.entries()) await t.query("insert into email_sequence_steps (sequence_id,day_offset,template_key,position) values ($1,$2,$3,$4) on conflict do nothing", [row.id, day, tpl, i + 1]);
      }
      for (const k of defaultKnowledge()) await t.query("insert into knowledge_base (key,title,body,source,href,approved) values ($1,$2,$3,$4,$5,true) on conflict (key) do nothing", [k.key, k.title, k.body, k.source, k.href]);
      await t.query("insert into site_settings (key, value) values ('seeded', $1)", [j({ at: new Date().toISOString() })]);
    });
  }

  if (opts.local) await seedLocalAccounts(d);
}

async function seedLocalAccounts(d: Db) {
  const file = join(process.cwd(), "db/local/dev-accounts.json");
  if (!existsSync(file)) return;
  const { hashPassword } = await import("../auth/password");
  const { accounts } = JSON.parse(readFileSync(file, "utf8")) as { accounts: { email: string; name: string; role: string; password: string }[] };
  for (const a of accounts) {
    await d.query("insert into users (email, full_name, role_id) values ($1,$2,$3) on conflict (email) do nothing", [a.email, a.name, a.role]);
    // Looked up separately, so an interrupted first start repairs itself on the next one.
    const [u] = await d.query<{ id: string }>("select id from users where email = $1 and not exists (select 1 from local_auth.credentials c where c.user_id = users.id)", [a.email]);
    if (u) await d.query("insert into local_auth.credentials (user_id, password_hash) values ($1,$2) on conflict do nothing", [u.id, await hashPassword(a.password)]);
  }
}
