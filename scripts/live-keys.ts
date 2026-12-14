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

/** Asks until the answer is usable, and says what arrived, because hidden input otherwise looks like nothing happened. */
async function want(label: string, check: (a: string) => string | undefined) {
  for (;;) {
    const a = (await ask(label)).replace(/^["']|["']$/g, ""), wrong = a ? check(a) : "Nothing arrived.";
    if (!wrong) { console.log(`   Received ${a.length} characters.`); return a; }
    console.log(`   ${wrong} Please try again.`);
  }
}
/** The connection string without its password, kept outside Git so it needn't be pasted each time. */
const POOLER = ".data/live-pooler.txt";
const pooled = (u: string) => /^postgres(ql)?:\/\/postgres\.[a-z0-9]+:.*@[^@]+:6543\//.test(u);
const isPublic = (k: string) => /^sb_publishable_/.test(k), isSecret = (k: string) => /^sb_secret_/.test(k), isOld = (k: string) => /^ey[\w-]+\./.test(k);
const keyCheck = (k: string) => (isPublic(k) || isSecret(k) || isOld(k) ? undefined : "That isn't a Supabase key. It starts with sb_publishable_ or sb_secret_.");

async function main() {
  console.log("What you paste stays hidden and is saved only on this computer. Press Enter after each paste.\n");

  const known = existsSync(POOLER) ? readFileSync(POOLER, "utf8").trim() : "";
  let url = pooled(known) ? known : await want("Transaction pooler connection string: ", (u) => (pooled(u) ? undefined : "Choose the Transaction pooler string. It contains port 6543."));
  const pass = await want("1 of 3. Database password: ", (a) => (isPublic(a) || isSecret(a) ? "That is an API key. This question needs the database password." : undefined));
  url = url.replace(/^(postgres(?:ql)?:\/\/[^:]+):.*@([^@]+)$/, (_, a: string, b: string) => `${a}:${encodeURIComponent(pass)}@${b}`);
  const ref = /\/\/postgres\.([a-z0-9]+):/.exec(url)![1], site = `https://${ref}.supabase.co`;

  // Either order is fine: the new keys say what they are.
  const k1 = await want("2 of 3. Publishable key (sb_publishable_...): ", keyCheck);
  const k2 = await want("3 of 3. Secret key (sb_secret_...): ", (k) => keyCheck(k) ?? (k === k1 || (isPublic(k) && isPublic(k1)) || (isSecret(k) && isSecret(k1)) ? `That is another ${isSecret(k1) ? "secret" : "publishable"} key. This needs the ${isSecret(k1) ? "publishable" : "secret"} one.` : undefined));
  const [anon, service] = isSecret(k1) || isPublic(k2) ? [k2, k1] : [k1, k2];

  process.stdout.write("\nChecking the database... ");
  const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10_000 });
  try { await c.connect(); await c.query("select 1"); await c.end(); console.log("works"); } catch (e) { stop(`The database refused: ${e instanceof Error ? e.message : e}`); }

  const get = (path: string, key: string) => fetch(site + path, { headers: { apikey: key, ...(key.startsWith("ey") ? { authorization: `Bearer ${key}` } : {}) }, signal: AbortSignal.timeout(10_000) });
  process.stdout.write("Checking the keys... ");
  if (!(await get("/auth/v1/settings", anon)).ok) stop("Supabase refused the publishable key.");
  if (!(await get("/auth/v1/admin/users?per_page=1", service)).ok) stop("Supabase refused the secret key.");
  if ((await get("/auth/v1/admin/users?per_page=1", anon)).ok) stop("The first key has full access. Never use a secret key there, because browsers can see it.");
  console.log("work");

  const env: Record<string, string | undefined> = {
    ...old, // keeps the email settings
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
