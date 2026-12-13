import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Db } from "./driver";

const ROOT = process.cwd();

/** Applies supabase/migrations in order, each in its own transaction, and records what ran. */
export async function migrate(d: Db, opts: { local: boolean; log?: (s: string) => void }): Promise<string[]> {
  if (opts.local) await d.exec(readFileSync(join(ROOT, "db/local/000_supabase_shim.sql"), "utf8"));
  await d.exec("create schema if not exists app; create table if not exists app.migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await d.query<{ name: string }>("select name from app.migrations")).map((r) => r.name));
  const ran: string[] = [];
  for (const f of readdirSync(join(ROOT, "supabase/migrations")).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    const sql = readFileSync(join(ROOT, "supabase/migrations", f), "utf8");
    // Multi-statement text must be sent without parameters; both drivers then run it as one script.
    try {
      await d.exec(`begin;\n${sql}\ninsert into app.migrations (name) values ('${f.replace(/'/g, "''")}');\ncommit;`);
    } catch (e) {
      await d.exec("rollback").catch(() => {});
      throw new Error(`Migration ${f} failed: ${e instanceof Error ? e.message : e}`);
    }
    ran.push(f);
    opts.log?.(`applied ${f}`);
  }
  return ran;
}
