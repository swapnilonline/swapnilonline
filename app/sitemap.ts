import type { MetadataRoute } from "next";
import { INDUSTRIES } from "@/content/platform/site-copy";
import { allPosts } from "@/lib/blog";
import { site } from "@/lib/site";
import { getArticles, getCaseStudies, getPortfolio, getServices } from "@/server/content";

export const revalidate = 3600;
// `lastModified` is given only where we know it. A made-up date on every page teaches search engines to ignore it.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, articles, cases, portfolio] = await Promise.all([getServices(), getArticles(), getCaseStudies(), getPortfolio()]);
  const main = ["", "/about", "/challenges", "/solutions", "/industries", "/results", "/pricing", "/free-tools", "/assessment", "/website-audit", "/revenue-calculator", "/ai-readiness", "/book", "/insights", "/resources", "/newsletter", "/contact", "/privacy", "/terms", "/cookies", "/refunds", "/blog", "/fit"];
  return [
    ...main.map((p) => ({ url: site.url + p, priority: p === "" ? 1 : 0.7 })), ...(portfolio.length ? [{ url: `${site.url}/portfolio` }] : []),
    ...services.map((s) => ({ url: `${site.url}/solutions/${s.slug}`, priority: 0.9 })), ...INDUSTRIES.map((i) => ({ url: `${site.url}/industries/${i.slug}`, priority: 0.8 })),
    ...cases.map((c) => ({ url: `${site.url}/results/${c.slug}` })), ...articles.map((a) => ({ url: `${site.url}/insights/${a.slug}`, lastModified: new Date(a.updated_at ?? a.published_on), priority: 0.8 })),
    ...allPosts().map((p) => ({ url: `${site.url}/blog/${p.slug}`, lastModified: new Date(p.updated ?? p.date), priority: 0.4 })),
  ];
}
