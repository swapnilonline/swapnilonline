import "server-only";
import { defaultKnowledge } from "@/content/platform/knowledge";
import type { Package } from "@/content/platform/packages";
import type { Service } from "@/content/platform/services";
import { query, tx } from "./db";

/** Rewrites the assistant's price and service facts from the live records, so it can never quote an old price. */
export async function syncKnowledge() {
  const [packages, services] = await Promise.all([query<Package>("select slug, kind, category, name, tagline, price, setup_fee, includes, limits, excludes, support, highlight, position from pricing_packages where status = 'published' order by position"), query<Service>("select slug, title, short_title, outcome, summary, position, content from services where status = 'published' order by position")]);
  const facts = defaultKnowledge(packages, services).filter((k) => /^(price|service):|^pricing:summary$/.test(k.key));
  await tx(async (t) => {
    await t.query("delete from knowledge_base where (key like 'price:%' or key like 'service:%' or key = 'pricing:summary') and key <> all($1)", [facts.map((k) => k.key)]);
    for (const k of facts) await t.query("insert into knowledge_base (key,title,body,source,href,approved) values ($1,$2,$3,$4,$5,true) on conflict (key) do update set title = excluded.title, body = excluded.body, href = excluded.href", [k.key, k.title, k.body, k.source, k.href]);
  });
}
