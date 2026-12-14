/**
 * Checks the Razorpay live key and prepares the settings for Vercel. It only reads: no payment link is created.
 * Use a separate secret for this site, so other sites on the same Razorpay account aren't affected.
 *   npm run live:payments
 */
import { randomBytes } from "node:crypto";
import { ask, copy, readLive, saveLive, want } from "./live";

async function main() {
  console.log("What you paste as the secret stays hidden.\n");
  const id = await want("Razorpay key ID: ", /^rzp_live_\w+$/, "It starts with rzp_live_. Test keys don't belong on the live site: anyone could book with a test card.", false);
  for (;;) {
    const secret = await want("Razorpay key secret: ", /^\w{16,}$/, "That doesn't look like the secret.");
    const r = await fetch("https://api.razorpay.com/v1/payment_links?count=1", { headers: { authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}` }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) { console.log(`   ${r.status === 401 ? "Razorpay refused that key and secret." : `Razorpay answered with an error (${r.status}).`} Please try again.`); continue; }
    console.log("   Razorpay accepted the key.\n");
    const hook = readLive().RAZORPAY_WEBHOOK_SECRET || randomBytes(24).toString("hex");
    console.log(`Now in Razorpay: Account & Settings, Webhooks, Add New Webhook.\n  URL:     https://www.swapnilonline.com/api/webhooks/razorpay\n  Secret:  ${copy(hook) ? "already on your clipboard, so just paste" : hook}\n  Event:   payment_link.paid\n`);
    await ask("Press Enter once the webhook is saved. ", false);
    const live = /^y(es)?$/i.test(await ask("Has Razorpay approved swapnilonline.com, and do you want to take real payments now? Type yes or no: ", false));
    const copied = saveLive({ RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: hook, PAYMENTS_LIVE: String(live) });
    console.log(`\nSaved 4 payment settings. Real payments are ${live ? "ON once these are in Vercel" : "OFF. Run this again after Razorpay approves the website"}.${copied ? "\nThey are on your clipboard, ready to paste into Vercel." : ""}`);
    return;
  }
}
main().then(() => process.exit(0), (e) => { console.error(`\n${e instanceof Error ? e.message : e}`); process.exit(1); });
