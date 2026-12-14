/**
 * Connects Google Calendar: asks for the OAuth client, opens Google's own approval page, tests the connection and
 * prepares the settings for Vercel. The test adds one private event and removes it again.
 *   npm run live:calendar
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { calendarBusy, calendarCreate, calendarDelete } from "@/server/integrations/providers";
import { saveLive, want } from "./live";

// The least that does the job: see when you're busy, and manage events. Not your contacts, email or files.
const SCOPES = ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.freebusy"];

async function approve(id: string, secret: string): Promise<string> {
  const state = randomBytes(16).toString("hex"), verifier = randomBytes(32).toString("base64url");
  const server = createServer(); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const redirect_uri = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: id, redirect_uri, response_type: "code", scope: SCOPES.join(" "), access_type: "offline", prompt: "consent select_account", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" })}`;
  console.log("\nYour browser opens now. Choose contact@swapnilonline.com and allow both calendar permissions.\nWaiting for you...");
  spawn("open", [url], { stdio: "ignore", detached: true }).on("error", () => console.log(`Open this address yourself:\n${url}`)).unref();
  const code = await new Promise<string>((done, fail) => {
    const timer = setTimeout(() => fail(new Error("No answer after 10 minutes. Run the command again.")), 600_000);
    server.on("request", (req, res) => {
      const q = new URL(req.url ?? "/", redirect_uri).searchParams;
      if (!q.has("state")) { res.writeHead(404).end(); return; }
      const good = q.get("state") === state && q.get("code");
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8" }).end(good ? "Done. You can close this tab and go back to the terminal." : "That didn't work. Go back to the terminal.");
      clearTimeout(timer);
      if (good) done(q.get("code")!); else fail(new Error(`Google didn't approve it (${q.get("error") ?? "wrong reply"}). Run the command again.`));
    });
  }).finally(() => { server.close(); server.closeAllConnections(); });
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: id, client_secret: secret, code, code_verifier: verifier, redirect_uri, grant_type: "authorization_code" }), signal: AbortSignal.timeout(20_000) });
  const t = (await r.json()) as { refresh_token?: string; scope?: string; error?: string; error_description?: string };
  if (!t.refresh_token) throw new Error(`Google refused: ${t.error_description ?? t.error ?? r.status}. Check the client ID and secret, then run the command again.`);
  if (!SCOPES.every((s) => t.scope?.split(" ").includes(s))) throw new Error("Both calendar boxes must be ticked on Google's page. Run the command again.");
  return t.refresh_token;
}
async function main() {
  console.log("What you paste as the secret stays hidden.\n");
  const id = await want("Client ID: ", /^[\w-]+\.apps\.googleusercontent\.com$/, "It ends with .apps.googleusercontent.com.", false);
  const secret = await want("Client secret: ", /^[\w-]{20,}$/, "That doesn't look like the client secret.");
  const env = { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret, GOOGLE_REFRESH_TOKEN: await approve(id, secret), GOOGLE_CALENDAR_ID: "primary" };
  Object.assign(process.env, env);
  console.log("\nApproved. Testing...");
  const start = new Date(Date.now() + 86_400_000), end = new Date(start.getTime() + 15 * 60_000);
  try {
    await calendarBusy(new Date(), end);
    const ev = await calendarCreate({ summary: "Website test, removed by itself", description: "", start, end, requestId: randomBytes(8).toString("hex") });
    await calendarDelete(ev.id);
    console.log(`Your calendar can be read and written${ev.meetUrl ? ", and Meet links are created" : ", but no Meet link came back. Bookings will use the link from Settings, Booking"}.`);
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    throw new Error(/has not been used|disabled|accessNotConfigured/i.test(m) ? "The Google Calendar API isn't switched on in that project yet. Switch it on, wait a minute and run the command again." : m);
  }
  const copied = saveLive(env);
  console.log(`\nSaved 4 calendar settings.${copied ? " They are on your clipboard, ready to paste into Vercel." : ""}`);
}
main().then(() => process.exit(0), (e) => { console.error(`\n${e instanceof Error ? e.message : e}`); process.exit(1); });
