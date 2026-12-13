import "server-only";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { SERVICES, type Service } from "@/content/platform/services";
import { PACKAGES, type Package } from "@/content/platform/packages";
import { EDITORIAL_CATEGORIES, MILESTONES, RESOURCES, type Resource } from "@/content/platform/resources";
import { parseFrontmatter } from "@/lib/blog";
import { extractFaq, renderMarkdown, slugify } from "@/lib/markdown";
import { reviews, trustpilot } from "@/lib/reviews";
import { dbEnabled, query } from "./db";

/**
 * Public content. Reads published rows from the CMS, or the defaults in content/ when there is no database.
 * Only approved, published items ever leave this file, so a draft cannot reach the website by accident.
 */
export type ArticleRow = {
  slug: string; title: string; description: string; body: string; category: string; category_name: string;
  keywords: string[]; related: string[]; lead_magnet: "assessment" | "calculator" | "audit" | "ai_readiness" | "none"; published_on: string; updated_at?: Date | null;
};
export type Article = ArticleRow & { html: string; faq: { q: string; a: string }[]; headings: { id: string; text: string }[]; minutes: number };

export function defaultArticles(): ArticleRow[] {
  const dir = join(process.cwd(), "content/insights");
  return readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
    const { meta, body } = parseFrontmatter(readFileSync(join(dir, f), "utf8"));
    const list = (s = "") => s.split(",").map((x) => x.trim()).filter(Boolean);
    return {
      slug: f.replace(/\.md$/, ""), title: meta.title, description: meta.description, body: body.trim(), category: meta.category,
      category_name: EDITORIAL_CATEGORIES.find((c) => c.slug === meta.category)?.name ?? "", keywords: list(meta.keywords), related: list(meta.related),
      lead_magnet: (meta.lead_magnet ?? "assessment") as ArticleRow["lead_magnet"], published_on: meta.date,
    };
  });
}

/** Build-time slug lists come from the defaults only: those functions run in a separate worker process. */
export const defaultServiceSlugs = () => SERVICES.map((s) => s.slug);
export const defaultArticleSlugs = () => defaultArticles().map((a) => a.slug);

async function fromDb<T>(sql: string, fallback: () => T[]): Promise<T[]> {
  if (!dbEnabled()) return fallback();
  try { return await query<T & Record<string, unknown>>(sql); } catch (e) {
    console.error("[content]", e instanceof Error ? e.message : e);
    return fallback();
  }
}

export const getServices = cache(() => fromDb<Service>("select slug, title, short_title, outcome, summary, position, content from services where status = 'published' order by position", () => SERVICES));
export const getPackages = cache(() => fromDb<Package>("select slug, kind, category, name, tagline, price, setup_fee, includes, limits, excludes, support, highlight, position from pricing_packages where status = 'published' order by position", () => PACKAGES));

export const getArticles = cache(async () => (await fromDb<ArticleRow>(
  `select a.slug, a.title, a.description, a.body, coalesce(c.slug,'') as category, coalesce(c.name,'') as category_name, a.keywords, a.related, a.lead_magnet, a.published_on, a.updated_at
   from articles a left join categories c on c.id = a.category_id
   where a.status = 'published' and a.published_on <= (now() at time zone 'Asia/Kolkata')::date order by a.published_on desc, a.title`, defaultArticles)));

export function toArticle(a: ArticleRow): Article {
  return {
    ...a, html: renderMarkdown(a.body), faq: extractFaq(a.body),
    headings: [...a.body.matchAll(/^## (.+)$/gm)].map((h) => ({ id: slugify(h[1]), text: h[1].trim() })),
    minutes: Math.max(1, Math.round(a.body.split(/\s+/).length / 220)),
  };
}

export type Testimonial = { author: string; role: string; company: string; body: string; video_url: string | null; source: string; source_url: string | null };
export const defaultTestimonials = (): (Testimonial & { position: number })[] =>
  reviews.map((r, i) => ({ author: r.name, role: r.date, company: "", body: r.quote, video_url: null, source: "Trustpilot", source_url: trustpilot.url, position: r.featured ? i : i + 50 }));
export const getTestimonials = cache(() => fromDb<Testimonial>("select author, role, company, body, video_url, source, source_url from testimonials where status = 'published' and approved_at is not null order by position", defaultTestimonials));

export type CaseStudy = {
  slug: string; title: string; client_name: string; industry: string; challenge: string; objectives: string[]; insight: string; implementation: string[]; duration: string;
  before_after: { label: string; before: string; after: string }[]; metrics: { label: string; value: string; verified: boolean; note?: string }[];
  service_slugs: string[]; media: { id: string; alt: string }[]; testimonial: { author: string; body: string; role: string } | null;
};
export const getCaseStudies = cache(() => fromDb<CaseStudy>(
  `select cs.slug, cs.title, cs.client_name, cs.industry, cs.challenge, cs.objectives, cs.insight, cs.implementation, cs.duration, cs.before_after,
     coalesce((select jsonb_agg(m - 'note') from jsonb_array_elements(cs.metrics) m where (m->>'verified')::boolean), '[]') as metrics, cs.service_slugs,
     coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'alt', m.alt)) from media_assets m where m.id = any(cs.media_ids) and m.is_public), '[]') as media,
     case when t.id is null then null else jsonb_build_object('author', t.author, 'body', t.body, 'role', t.role) end as testimonial
   from case_studies cs left join testimonials t on t.id = cs.testimonial_id and t.status = 'published'
   where cs.status = 'published' and cs.approved_at is not null order by cs.approved_at desc`, () => []));

export type PortfolioItem = { slug: string; title: string; client_name: string; industry: string; summary: string; url: string | null; year: number | null; media_id: string | null; logo_media_id: string | null; show_logo: boolean; case_study_slug: string | null };
export const getPortfolio = cache(() => fromDb<PortfolioItem>("select p.slug, p.title, p.client_name, p.industry, p.summary, p.url, p.year, p.media_id, p.logo_media_id, p.show_logo, cs.slug as case_study_slug from portfolio_projects p left join case_studies cs on cs.slug = p.case_study_slug and cs.status = 'published' where p.status = 'published' and p.approved_at is not null order by p.position, p.title", () => []));

export type Milestone = { kind: "career" | "teaching" | "speaking"; year_label: string; title: string; body: string };
export const getMilestones = cache(() => fromDb<Milestone>("select kind, year_label, title, body from career_milestones where status = 'published' order by kind, position", () => MILESTONES.filter((m) => m.status === "published").map(({ kind, year_label, title, body }) => ({ kind, year_label, title, body }))));

export const getResources = cache(() => fromDb<Resource>("select slug, title, description, kind, content, is_gated, position from resources where status = 'published' order by position", () => RESOURCES));
