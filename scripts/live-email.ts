/**
 * Asks for the ZeptoMail key, sends one test email to your own address and prepares the settings for Vercel.
 *   npm run live:email -- contact@swapnilonline.com "Swapnil Shiwalay"
 */
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseEnv } from "node:util";
import { zeptoRequest, zeptoUrl } from "@/lib/zeptomail";

const FILE = ".env.live";
const HINTS: [RegExp, string][] = [
  [/TM_4001|invalid api token|access denied/i, "ZeptoMail refused that key. Copy the API key of your agent again."],
  [/domain|sender|from address|TM_3201|TM_4/i, "ZeptoMail doesn't accept this sender yet. Check that swapnilonline.com shows as verified and is linked to the agent."],
  [/credit|limit|quota/i, "The account has no sending allowance left right now."],
];
function ask(label: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((done) => {
    rl.question(label, (a) => { rl.close(); process.stdout.write("\n"); done(a.trim().replace(/^["']|["']$/g, "")); });
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => {};
  });
}
async function main() {
  const [address, name] = process.argv.slice(2);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address ?? "") || !name) throw new Error('Usage: npm run live:email -- you@yourdomain.com "Your Name"');
  const old = existsSync(FILE) ? parseEnv(readFileSync(FILE, "utf8")) : {};
  console.log(`Email will come from ${name} <${address}>.\nAfter you enter the key, one test email goes to ${address}. What you paste stays hidden.\n`);
  process.env.EMAIL_FROM = `${name} <${address}>`; process.env.EMAIL_REPLY_TO = address;
  for (;;) {
    const key = await ask("ZeptoMail API key: ");
    if (key.length < 20) { console.log("   That is too short to be the key. Please try again."); continue; }
    process.env.ZEPTOMAIL_TOKEN = key.replace(/^zoho-enczapikey\s+/i, "");
    console.log(`   Received ${key.length} characters. Sending the test...`);
    // A key works only in the region its account was opened in, so try each until one knows the key.
    let why = "", ok = false;
    for (const host of ["cpaas.zoho.com", "cpaas.zoho.in"]) {
      process.env.ZEPTOMAIL_HOST = host;
      const r = await fetch(zeptoUrl(), { ...zeptoRequest({ to: address, subject: "Your website email works", html: "<p>This test came from the swapnilonline.com setup. Email is ready.</p>", text: "This test came from the swapnilonline.com setup. Email is ready." }), signal: AbortSignal.timeout(20_000) });
      ok = r.ok; if (ok) break;
      const t = (await r.text()).slice(0, 400); if (!why || !/TM_4001/.test(t)) why = t;
      if (!/TM_4001/.test(t)) break;
    }
    if (ok) break;
    console.log(`   ${HINTS.find(([re]) => re.test(why))?.[1] ?? "ZeptoMail refused the test."}\n   Its answer: ${why}\n`);
  }
  const env = {
    ZEPTOMAIL_TOKEN: process.env.ZEPTOMAIL_TOKEN!, ZEPTOMAIL_HOST: process.env.ZEPTOMAIL_HOST!, EMAIL_FROM: process.env.EMAIL_FROM, EMAIL_REPLY_TO: address, LEAD_TO_EMAIL: address,
    ZEPTOMAIL_WEBHOOK_SECRET: old.ZEPTOMAIL_WEBHOOK_SECRET || randomBytes(24).toString("hex"), OUTBOUND_ENABLED: "true",
  };
  const lines = (o: Record<string, string | undefined>) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join("\n") + "\n";
  writeFileSync(FILE, lines({ ...old, ...env }), { mode: 0o600 });
  const copied = process.platform === "darwin" && spawnSync("pbcopy", { input: lines(env) }).status === 0;
  console.log(`\nZeptoMail accepted the test. Look for it in the inbox of ${address}.\nSaved ${Object.keys(env).length} email settings to ${FILE}.${copied ? " They are on your clipboard, ready to paste into Vercel." : ""}`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
