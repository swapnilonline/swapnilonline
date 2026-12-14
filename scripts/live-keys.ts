/**
 * Asks for the Supabase keys of the live site, checks them and saves them to .env.live (ignored by Git).
 * Local work keeps using the test database: Next.js never reads .env.live.
 *   npm run live:keys
 */
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseEnv } from "node:util";
import pg from "pg";

const FILE = ".env.live";
const old = existsSync(FILE) ? parseEnv(readFileSync(FILE, "utf8")) : {};

/** Reads one line without showing it, so nothing secret stays on the screen. */
function ask(label: string, hidden = true): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((done) => {
    rl.question(label, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); done(a.trim()); });
    if (hidden) (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => {};
  });
}
const stop = (m: string): never => { console.error(`\n${m}\nNothing was saved. Run the command again.`); process.exit(1); };

async function main() {
  console.log("What you paste stays hidden and is saved only on this computer.\n");

  let url = await ask("1 of 4. Transaction pooler connection string (Connect, then Direct or Connection string): ");
  if (!/^postgres(ql)?:\/\//.test(url)) stop("That doesn't start with postgresql://.");
  const pass = await ask("2 of 4. Database password (Enter if it's already in the string): ");
  if (pass) url = url.replace(/^(postgres(?:ql)?:\/\/[^:]+):.*@([^@]+)$/, (_, a: string, b: string) => `${a}:${encodeURIComponent(pass)}@${b}`);
  if (/\[YOUR-PASSWORD\]/i.test(url)) stop("The password is still missing.");
  const ref = /\/\/postgres\.([a-z0-9]+):/.exec(url)?.[1];
  if (!ref || !/:6543\//.test(url)) stop("Choose the Transaction pooler string. It contains port 6543.");
  const site = `https://${ref}.supabase.co`;

  const anon = await ask("3 of 4. Publishable key, or the older anon key: ");
  const service = await ask("4 of 4. Secret key, or the older service_role key: ");
  if (!anon || !service) stop("Both keys are needed.");
  if (anon === service || /^sb_secret_/.test(anon) || /^sb_publishable_/.test(service)) stop("The two keys are swapped or the same.");

  process.stdout.write("\nChecking the database... ");
  const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10_000 });
  try { await c.connect(); await c.query("select 1"); await c.end(); console.log("works"); } catch (e) { stop(`The database refused: ${e instanceof Error ? e.message : e}`); }

  const get = (path: string, key: string) => fetch(site + path, { headers: { apikey: key, ...(key.startsWith("ey") ? { authorization: `Bearer ${key}` } : {}) }, signal: AbortSignal.timeout(10_000) });
  process.stdout.write("Checking the keys... ");
  if (!(await get("/auth/v1/settings", anon)).ok) stop("Supabase refused the publishable key.");
  if (!(await get("/auth/v1/admin/users?per_page=1", service)).ok) stop("Supabase refused the secret key.");
  if ((await get("/auth/v1/admin/users?per_page=1", anon)).ok) stop("The first key has full access. Never use a secret key there, because browsers can see it.");
  console.log("work");

  const env: Record<string, string> = {
    DATABASE_URL: url, NEXT_PUBLIC_SUPABASE_URL: site, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: service,
    // Kept when they exist: changing APP_SECRET breaks links already sent.
    APP_SECRET: old.APP_SECRET || randomBytes(48).toString("base64url"), CRON_SECRET: old.CRON_SECRET || randomBytes(32).toString("base64url"),
    NEXT_PUBLIC_SITE_URL: "https://www.swapnilonline.com",
  };
  const text = Object.entries(env).map(([k, v]) => `${k}="${v}"`).join("\n") + "\n";
  writeFileSync(FILE, text, { mode: 0o600 });
  const copied = process.platform === "darwin" && spawnSync("pbcopy", { input: text }).status === 0;
  console.log(`\nSaved ${Object.keys(env).length} settings to ${FILE}.`);
  console.log(copied ? "They are also on your clipboard. In Vercel: Settings, Environment Variables, choose Production, paste into the first Key box, Save.\nThen copy something else to clear the clipboard." : `Copy the contents of ${FILE} into Vercel: Settings, Environment Variables, Production.`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
