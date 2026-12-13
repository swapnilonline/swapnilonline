import "server-only";
import { revalidatePath } from "next/cache";

import { json, query } from "../db";

/**
 * One description per content type. The admin list, the editor and the save action all read from here,
 * so adding a field means adding a line.
 */
export type F = {
  key: string; label: string; hint?: string; col?: "full"; required?: boolean; max?: number; rows?: number;
  type: "text" | "area" | "markdown" | "number" | "year" | "check" | "select" | "lines" | "jsonlines" | "rows" | "media" | "medias" | "url" | "date" | "sections";
  options?: { value: string; label: string }[]; from?: "categories" | "testimonials"; columns?: { key: string; label: string; type?: "text" | "area" | "number" | "check"; width?: string }[];
  /** Stored inside the `content` object instead of its own column. */
  nested?: boolean;
};
export type ContentType = { table: string; title: string; one: string; intro: string; titleKey: string; sub: string; slug: boolean; order: string; view?: (slug: string) => string; gate: "none" | "approve" | "permission" | "facts"; gateText?: string; fields: F[]; noAdd?: boolean };

const MAGNETS = [{ value: "assessment", label: "Business health assessment" }, { value: "audit", label: "Website audit" }, { value: "calculator", label: "Revenue calculator" }, { value: "ai_readiness", label: "AI readiness assessment" }, { value: "none", label: "None" }], POSITION: F = { key: "position", label: "Order", type: "number", hint: "Lower numbers come first" };
export const CONTENT: Record<string, ContentType> = {
  articles: { table: "articles", title: "Blog", one: "article", intro: "Articles in Insights.", titleKey: "title", sub: "coalesce(published_on::text, 'No date')", slug: true, order: "published_on desc nulls first, title", view: (s) => `/insights/${s}`, gate: "approve", fields: [
    { key: "title", label: "Title", type: "text", required: true, max: 140, col: "full" }, { key: "description", label: "Short description", type: "area", rows: 2, hint: "Shown in lists and search results. About 150 characters.", max: 300, required: true, col: "full" },
    { key: "body", label: "Article", type: "markdown", rows: 26, col: "full", required: true, hint: "Markdown. Use ## for headings. A section called “Questions” with ### questions becomes the FAQ." }, { key: "category_id", label: "Category", type: "select", from: "categories" }, { key: "published_on", label: "Publish on", type: "date", hint: "A future date keeps it hidden until then" },
    { key: "lead_magnet", label: "Offer at the end", type: "select", options: MAGNETS, required: true }, { key: "keywords", label: "Keywords", type: "lines" }, { key: "related", label: "Related articles", type: "lines", hint: "Addresses of other articles, one per line" } ] },
  "case-studies": { table: "case_studies", title: "Case studies", one: "case study", intro: "Only approved studies appear on the site, and only figures you mark as verified are shown.", titleKey: "title", sub: "client_name", slug: true, order: "updated_at desc", view: (s) => `/results/${s}`, gate: "facts", gateText: "The client has agreed to this being public, and I have seen the evidence for every figure marked as verified.", fields: [
    { key: "title", label: "Title", type: "text", required: true, max: 160, col: "full" }, { key: "client_name", label: "Client name", type: "text", hint: "Or a description, if they'd rather not be named" }, { key: "industry", label: "Industry", type: "text" }, { key: "duration", label: "Duration", type: "text" }, { key: "testimonial_id", label: "Testimonial", type: "select", from: "testimonials" },
    { key: "challenge", label: "The challenge", type: "area", rows: 4, col: "full", required: true }, { key: "objectives", label: "Objectives", type: "jsonlines" }, { key: "implementation", label: "What was done", type: "jsonlines" }, { key: "insight", label: "The insight", type: "area", rows: 3, col: "full" },
    { key: "before_after", label: "Before and after", type: "rows", col: "full", columns: [{ key: "label", label: "Measure" }, { key: "before", label: "Before" }, { key: "after", label: "After" }] }, { key: "metrics", label: "Results", type: "rows", col: "full", hint: "Unverified figures stay hidden from visitors", columns: [{ key: "label", label: "Measure" }, { key: "value", label: "Figure" }, { key: "note", label: "Evidence, private" }, { key: "verified", label: "Verified", type: "check", width: "0 1 70px" }] },
    { key: "service_slugs", label: "Services", type: "lines", hint: "Addresses of services, one per line" }, { key: "media_ids", label: "Pictures", type: "medias" }, { key: "verification_notes", label: "Verification notes, private", type: "area", rows: 4, col: "full", hint: "Where the evidence is, and who at the client agreed to publication" } ] },
  portfolio: { table: "portfolio_projects", title: "Portfolio", one: "portfolio item", intro: "Client work and names. Publish an item only after the client has agreed.", titleKey: "title", sub: "client_name", slug: true, order: "position, title", view: () => "/portfolio", gate: "permission", gateText: "The client has agreed to be named here.", fields: [
    { key: "title", label: "Title", type: "text", required: true, max: 140, col: "full" }, { key: "client_name", label: "Client name", type: "text" }, { key: "industry", label: "Industry", type: "text" }, { key: "summary", label: "What was done", type: "area", rows: 4, col: "full", required: true }, { key: "url", label: "Website", type: "url" }, { key: "year", label: "Year", type: "year" }, { key: "media_id", label: "Picture", type: "media" }, { key: "logo_media_id", label: "Logo", type: "media" }, { key: "show_logo", label: "Show the logo on the homepage", type: "check" }, { key: "case_study_slug", label: "Case study address", type: "text" }, POSITION ] },
  testimonials: { table: "testimonials", title: "Testimonials", one: "testimonial", intro: "Use the person's own words. Keep a note of where each one came from.", titleKey: "author", sub: "concat_ws(', ', nullif(role,''), nullif(company,''))", slug: false, order: "position, author", view: () => "/", gate: "permission", gateText: "These are the person's own words, and they agreed to this being public.", fields: [
    { key: "author", label: "Name", type: "text", required: true }, { key: "role", label: "Role or date", type: "text" }, { key: "company", label: "Company", type: "text" }, { key: "source", label: "Source", type: "text", hint: "For example Trustpilot, or direct" }, { key: "body", label: "Testimonial", type: "area", rows: 6, col: "full", required: true }, { key: "source_url", label: "Link to the original", type: "url" }, { key: "video_url", label: "Video link", type: "url" }, { key: "approval_note", label: "How it was approved, private", type: "area", rows: 2, col: "full", required: true }, POSITION ] },
  services: { table: "services", title: "Service pages", one: "service", intro: "The text of each solution page.", titleKey: "title", sub: "outcome", slug: true, order: "position", view: (s) => `/solutions/${s}`, gate: "approve", fields: [
    { key: "title", label: "Title", type: "text", required: true }, { key: "short_title", label: "Short title", type: "text", required: true }, { key: "outcome", label: "Outcome", type: "text", col: "full" }, { key: "summary", label: "Summary", type: "area", rows: 3, col: "full", required: true }, { key: "situation", label: "The reader's situation", type: "jsonlines", nested: true, col: "full" }, { key: "approach", label: "Approach", type: "area", rows: 4, nested: true, col: "full" }, { key: "deliverables", label: "Deliverables", type: "rows", nested: true, col: "full", columns: [{ key: "title", label: "Title" }, { key: "body", label: "Description", type: "area", width: "2 1 280px" }] }, { key: "measures", label: "How success is measured", type: "jsonlines", nested: true }, { key: "excluded", label: "Not included", type: "jsonlines", nested: true }, { key: "timeline", label: "Timeline", type: "area", rows: 3, nested: true }, { key: "investment", label: "Investment", type: "area", rows: 3, nested: true }, { key: "faqs", label: "Questions", type: "rows", nested: true, col: "full", columns: [{ key: "q", label: "Question" }, { key: "a", label: "Answer", type: "area", width: "2 1 280px" }] }, { key: "seoTitle", label: "Search title", type: "text", nested: true }, { key: "seoDescription", label: "Search description", type: "area", rows: 2, nested: true }, POSITION ] },
  packages: { table: "pricing_packages", title: "Packages and prices", one: "package", intro: "Prices here appear on the website, in the assistant's answers and in new proposals. Existing customers keep their agreed price.", titleKey: "name", sub: "'₹' || trim(to_char(price, 'FM99,99,99,990')) || case when setup_fee > 0 then ' plus setup ₹' || trim(to_char(setup_fee, 'FM99,99,99,990')) else '' end", slug: true, order: "kind desc, position", view: () => "/pricing", gate: "approve", fields: [
    { key: "name", label: "Name", type: "text", required: true }, { key: "tagline", label: "One-line description", type: "text" }, { key: "price", label: "Price in ₹, before GST", type: "number", required: true }, { key: "setup_fee", label: "Setup fee in ₹", type: "number" }, { key: "kind", label: "Kind", type: "select", required: true, options: [{ value: "retainer", label: "Consulting retainer" }, { value: "care", label: "Website care" }, { value: "consultation", label: "Consultation" }] }, { key: "category", label: "Counts towards", type: "select", required: true, options: [{ value: "consulting", label: "Consulting" }, { value: "automation", label: "AI and automation" }, { value: "care", label: "Website care" }, { value: "other", label: "Other" }] }, { key: "highlight", label: "Label", type: "text", hint: "For example Recommended for Established Businesses" }, { key: "support", label: "Support", type: "text" }, { key: "includes", label: "Includes", type: "jsonlines" }, { key: "limits", label: "Limits", type: "jsonlines" }, { key: "excludes", label: "Charged separately", type: "jsonlines" }, POSITION ] },
  milestones: { table: "career_milestones", title: "Career, teaching and speaking", one: "entry", intro: "The timeline on the About page. Add only what you can support.", titleKey: "title", sub: "kind || ', ' || year_label", slug: false, order: "kind, position", view: () => "/about", gate: "facts", gateText: "This is accurate.", fields: [
    { key: "title", label: "Title", type: "text", required: true }, { key: "year_label", label: "Year or period", type: "text", required: true }, { key: "kind", label: "Section", type: "select", required: true, options: [{ value: "career", label: "Career" }, { value: "teaching", label: "Teaching and mentoring" }, { value: "speaking", label: "Speaking" }] }, POSITION, { key: "body", label: "Description", type: "area", rows: 4, col: "full" } ] },
  resources: { table: "resources", title: "Resources and downloads", one: "resource", intro: "Checklists and guides. The PDF is made from this text.", titleKey: "title", sub: "kind", slug: true, order: "position", view: () => "/resources", gate: "approve", fields: [
    { key: "title", label: "Title", type: "text", required: true, col: "full" }, { key: "description", label: "Description", type: "area", rows: 2, col: "full", required: true }, { key: "kind", label: "Kind", type: "select", required: true, options: [{ value: "checklist", label: "Checklist" }, { value: "guide", label: "Guide" }] }, { key: "is_gated", label: "Ask for an email address before the download", type: "check" }, { key: "content", label: "Sections", type: "sections", rows: 18, col: "full", required: true, hint: "Start each section with ## and its title, then one point per line" }, POSITION ] },
};

const asText = (v: unknown) => (Array.isArray(v) ? v.join("\n") : String(v ?? ""));
/** Turns a stored value into what the form field shows. */
export function toForm(f: F, row: Record<string, unknown>): unknown {
  const v = f.nested ? (row.content as Record<string, unknown> | undefined)?.[f.key] : row[f.key];
  if (f.type === "sections") return ((v as { title: string; items: string[] }[]) ?? []).map((s) => `## ${s.title}\n${s.items.join("\n")}`).join("\n\n");
  if (f.type === "lines" || f.type === "jsonlines" || f.type === "medias") return asText(v);
  return v ?? (f.type === "rows" ? [] : f.type === "check" ? false : "");
}
export class FieldProblem extends Error { constructor(public field: string, message: string) { super(message); } }
/** Reads one field from the submitted form, checked against its type. */
export function fromForm(f: F, form: FormData): unknown {
  const raw = String(form.get(f.key) ?? "").replace(/\r\n?/g, "\n").trim(), bad = (m: string) => new FieldProblem(f.key, m), lines = () => raw.split("\n").map((s) => s.trim().slice(0, 600)).filter(Boolean).slice(0, 60);
  if (f.required && !raw) throw bad(`Fill in “${f.label}”`);
  if (raw.length > (f.max ?? 60_000)) throw bad(`“${f.label}” is too long`);
  switch (f.type) {
    case "check": return raw === "on";
    case "number": { const n = Number(raw.replace(/,/g, "") || 0); if (!Number.isFinite(n) || n < 0) throw bad(`“${f.label}” needs a number`); if (f.key === "position" && (!Number.isInteger(n) || n > 32000)) throw bad("Use a whole number for the order"); return n; }
    case "year": if (!raw) return null; if (!/^(19|20)\d\d$/.test(raw)) throw bad("Enter a four-digit year"); return Number(raw);
    case "url": if (!raw) return null; if (!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(raw)) throw bad("Use a full address starting with https://"); return raw;
    case "date": if (!raw) return null; if (!/^\d{4}-\d\d-\d\d$/.test(raw)) throw bad("Choose a date"); return raw;
    case "select": if (f.options && raw && !f.options.some((o) => o.value === raw)) throw bad(`Choose “${f.label}”`); return raw || null;
    case "media": if (raw && !/^[0-9a-f-]{36}$/.test(raw)) throw bad("Choose a picture"); return raw || null;
    case "medias": return lines().filter((x) => /^[0-9a-f-]{36}$/.test(x));
    case "lines": return lines();
    case "jsonlines": return lines();
    case "rows": { let r: unknown; try { r = JSON.parse(raw || "[]"); } catch { throw bad("That list couldn't be read"); } if (!Array.isArray(r) || r.length > 40) throw bad("That list is too long"); return r.map((x: Record<string, unknown>) => Object.fromEntries(f.columns!.map((c) => [c.key, c.type === "check" ? x[c.key] === true : String(x[c.key] ?? "").trim().slice(0, 2000)]))).filter((x) => Object.values(x).some((v) => v && v !== true)); }
    case "sections": { const out: { title: string; items: string[] }[] = []; for (const l of raw.split("\n").map((s) => s.trim()).filter(Boolean)) { if (l.startsWith("## ")) out.push({ title: l.slice(3), items: [] }); else if (!out.length) throw bad("Start with a section title, such as ## Enquiries"); else out[out.length - 1].items.push(l.replace(/^[-*]\s+/, "")); } if (out.some((s) => !s.items.length)) throw bad("Every section needs at least one point"); return out; }
    default: return raw;
  }
}
/** Database form of a value: JSON for jsonb columns, native arrays for text[] and uuid[]. */
export const toDb = (f: F, v: unknown) => (["jsonlines", "rows", "sections"].includes(f.type) ? json(v) : v);

export async function selectOptions(from: NonNullable<F["from"]>) {
  return query<{ value: string; label: string }>(from === "categories" ? "select id as value, name as label from categories order by name" : "select id as value, author as label from testimonials order by author");
}
/** Public pages are cached. Any published change clears them. */
export const refreshSite = () => revalidatePath("/", "layout");
