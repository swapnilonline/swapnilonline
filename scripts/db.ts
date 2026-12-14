/**
 * Database commands. Run them through npm:
 *   npm run db:migrate         apply new migrations and insert starting content
 *   npm run db:sample          add clearly marked sample records (local database only)
 *   npm run db:sample:remove   remove every sample record
 *   npm run db:owner -- you@example.com "Your Name"   create the first owner account
 *   npm run db:reset           delete the local database and its uploads
 *   npm run live:migrate, live:owner   the same two on the live database, using .env.live
 * DATABASE_URL decides which database is used. Without it, everything runs on the local one in .data/.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const live = process.argv.includes("--live");
const [cmd, ...args] = process.argv.slice(2).filter((a) => a !== "--live");
// The live site's settings are in their own file, so ordinary commands can't reach the live database by accident.
if (live) { if (!existsSync(".env.live")) { console.error("Run npm run live:keys first."); process.exit(1); } process.loadEnvFile(".env.live"); }
if (live && !["migrate", "owner"].includes(cmd ?? "")) { console.error("Only migrate and owner can run on the live database."); process.exit(1); }
// Next.js reads .env.local by itself; a plain script has to do it.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const local = !process.env.DATABASE_URL;
const where = local ? "the local database in .data/pglite" : `the database at ${new URL(process.env.DATABASE_URL!).host}`;

async function main() {
  if (cmd === "reset") {
    if (!local) throw new Error("db:reset only works on the local database. Unset DATABASE_URL first.");
    const pid = existsSync(".data/pglite.pid") ? Number(readFileSync(".data/pglite.pid", "utf8")) : 0;
    if (pid) { let alive = true; try { process.kill(pid, 0); } catch { alive = false; } if (alive) throw new Error(`The local database is in use by process ${pid}, usually the dev server. Stop it first.`); }
    for (const p of ["pglite", "pglite.pid", "uploads"]) rmSync(join(".data", p), { recursive: true, force: true });
    console.log("Local database deleted. The next start creates a fresh one."); return;
  }
  const { db, query } = await import("@/server/db"), d = await db(); // the local database migrates and seeds itself when it opens
  console.log(`Using ${where}`);
  if (cmd === "migrate") {
    if (!local) {
      const { migrate } = await import("@/server/db/migrate"), { seed } = await import("@/server/db/seed");
      const ran = await migrate(d, { local: false, log: console.log }); await seed(d, { local: false }); console.log(ran.length ? `${ran.length} migrations applied.` : "Already up to date.");
    } else console.log("Local database is up to date.");
  } else if (cmd === "owner") {
    const [email, name] = args; if (!email?.includes("@") || !name) throw new Error('Usage: npm run db:owner -- you@example.com "Your Name"');
    const e = email.toLowerCase(), { authAdapter } = await import("@/server/auth"), { baseUrl } = await import("@/lib/site"), a = authAdapter();
    if (!a) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY first.");
    if ((await query("select 1 from users where email = $1", [e])).length) throw new Error("That email already has an account. Use Forgot password on the sign-in page.");
    const inv = await a.invite(e); await query("insert into users (id, email, full_name, role_id, status) values ($1,$2,$3,'owner','active')", [inv.userId, e, name]);
    console.log(`Owner created. Open this link to choose a password:\n${baseUrl()}${inv.setupUrl}`);
  } else if (cmd === "sample" || cmd === "sample:remove") {
    const { addSample, removeSample } = await import("./sample");
    if (cmd === "sample") { if (!local && process.env.ALLOW_SAMPLE_DATA !== "true") throw new Error("Sample data is for local and staging databases. On staging, set ALLOW_SAMPLE_DATA=true for this one command."); await removeSample(); console.log(await addSample()); } else { await removeSample(); console.log("Sample records removed."); }
  } else throw new Error("Unknown command. See the top of scripts/db.ts.");
  await d.close();
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
