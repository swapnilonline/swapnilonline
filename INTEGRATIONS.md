# Integrations

Everything works without these, with the fallback shown. Settings → Integrations lists what has its keys. "Connected" there means the keys are present. It doesn't prove the provider accepted them, so run the test in each section.

None of these has been tested against the real service yet. The adapters were tested with signed sample requests and local stand-ins.

| Service | Without it |
|---|---|
| ZeptoMail | Resend sends instead if connected. Otherwise messages are saved as "Simulated" |
| Resend | Follow-up email is saved as "Simulated" |
| WhatsApp | Messages are saved as "Simulated" |
| Google Calendar | Slots come from your booking settings. An invitation file is attached to the email |
| Razorpay | Local test payment page. In production, paid bookings arrive as requests |
| PageSpeed | Speed results show "Not assessed" if Google refuses a call without a key |
| AI provider | The assistant quotes approved text. Reports use standard wording |

## ZeptoMail (confirmations, reports, invoices, sign-in links)

Zoho now calls this product CPaaS, so its pages may use either name.

1. Open an account with Zoho's India region and add `swapnilonline.com` as a domain. Add the DNS records it shows. Keep the existing Google MX and SPF records, or your normal email will stop.
2. Create an agent (older pages say Mail Agent) and copy its API key. `npm run live:email -- contact@swapnilonline.com "Swapnil Shiwalay"` asks for it, sends you a test, and copies every setting in steps 2 to 5 for Vercel.
3. Set `EMAIL_FROM` such as `Swapnil Shiwalay <hello@swapnilonline.com>`, `EMAIL_REPLY_TO`, and `LEAD_TO_EMAIL` for new-lead alerts.
4. On the agent's Webhooks page, set an Authentication Key and put the same value in `ZEPTOMAIL_WEBHOOK_SECRET`. Add a webhook to `https://www.swapnilonline.com/api/webhooks/zeptomail` for delivered, soft bounce, hard bounce and feedback loop.
5. Set `OUTBOUND_ENABLED=true` and redeploy.

Test: Admin → Email templates → open one → Send a test.

**Limits.** The first credit (10,000 emails) is free and credits expire. After that it is paid, so check the expiry date under Subscription. Until Zoho reviews the account there is a low daily limit. Newsletters and promotional email break its terms. The platform never sends those through ZeptoMail.

## Resend (follow-up sequences)

1. Add `swapnilonline.com` in Resend → Domains, and add the DNS records it shows.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` such as `Swapnil Shiwalay <hello@swapnilonline.com>`, and `EMAIL_REPLY_TO`.
3. Add a webhook to `https://www.swapnilonline.com/api/webhooks/resend` for delivered, opened, bounced, complained and failed. Put its secret in `RESEND_WEBHOOK_SECRET`.
4. Set `OUTBOUND_ENABLED=true`.

Test: Admin → Email templates → open one → Send a test. It should arrive, and the message log should move from Sent to Delivered.

## WhatsApp Cloud API

1. In Meta for Developers, create a Business app with WhatsApp and register a number.
2. Set `WHATSAPP_TOKEN` (a permanent system-user token), `WHATSAPP_PHONE_ID` and `WHATSAPP_APP_SECRET`. Set `WHATSAPP_API_VERSION` if Meta asks for a newer version.
3. Choose any random text for `WHATSAPP_VERIFY_TOKEN`. Enter the same text in Meta's webhook form with `https://www.swapnilonline.com/api/webhooks/whatsapp`, and subscribe to `messages`.
4. Submit each template under Admin → WhatsApp templates for Meta's approval, with the same name. Mark it approved in the admin afterwards.

Only people who agreed to WhatsApp are messaged. A reply of STOP ends it at once.

## Google Calendar and Meet

Use the Google Workspace account that owns the calendar (contact@swapnilonline.com).

1. In Google Cloud, create a project and turn on the **Google Calendar API**.
2. Set up the consent screen with audience **Internal**. Nothing needs Google's review and the approval doesn't expire. With "External" in "Testing" it stops working after about a week.
3. Create an OAuth client of type **Desktop app**.
4. Run `npm run live:calendar`. It asks for the client ID and secret, opens Google's approval page, tests the calendar and copies the settings for Vercel.

It can only see when you're busy and manage events.

Test: block an hour in Google Calendar and check that it disappears from `/book`. Then book a slot and look for the Meet link.

## Razorpay

The live key is shared with other sites on the same Razorpay account. **Never rotate or delete the Primary secret for this site.** Generate a second one.

1. In Razorpay, add `https://www.swapnilonline.com` as an additional website and wait for approval.
2. Under Secrets, use **Generate secret** and name it `swapnilonline`.
3. Run `npm run live:payments`. It checks the key, gives you the webhook secret for `https://www.swapnilonline.com/api/webhooks/razorpay` (event `payment_link.paid`) and copies the settings for Vercel.
4. Payments start only with `PAYMENTS_LIVE=true`. Until then, paid bookings arrive as requests.

Use test keys on a local copy only. On the live site anyone could "pay" with a test card.

A payment counts only when the signed webhook arrives and the amount matches. Payments from the other sites are ignored. Two things to do by hand in Razorpay: refunds, and cancelling a payment link after you void an invoice.

## AI provider

Set `AI_PROVIDER`, `AI_API_KEY` and `AI_MODEL`. Use `anthropic` or `openai`. For any other service that speaks the OpenAI chat format, also set `AI_BASE_URL`.

The assistant receives approved facts and the visitor's question. Email addresses and phone numbers are removed first. It never sees CRM records. If a reply breaks a rule, such as quoting a price that isn't published or promising a result, the visitor gets the approved text instead.

Set a monthly spending limit with the provider.

## Website checks

Create a PageSpeed Insights key in Google Cloud, limit it to that one API, and set `PAGESPEED_API_KEY`.

## Analytics

Google Analytics runs on the live site only. The ID is in `lib/analytics-id.ts`; `NEXT_PUBLIC_GA_ID` replaces it. Nothing loads until a visitor accepts analytics cookies.

Google's script always reports the full address of the page it starts on. So `lib/client/ga.ts` never starts it on pages opened with a private link, such as a booking, proposal or report. Keep **Enhanced measurement off** in the Analytics stream, because it would collect addresses by itself. No names, emails, phone numbers or form answers are sent.

`NEXT_PUBLIC_GTM_ID` loads Tag Manager instead and doesn't have this protection. Don't set it without checking what its tags send.

The admin's own charts come from the database and work without Google.

## Turnstile

Set both Turnstile keys to show Cloudflare's human check on public forms.

## n8n

Set `EVENTS_WEBHOOK_URL` and `EVENTS_WEBHOOK_SECRET`. Events carry record ids and status, never contact details.

| Event | When |
|---|---|
| `lead.created` | A new lead arrives |
| `lead.high_priority` | A lead's score crosses the high-priority line |
| `lead.stage` | A lead changes stage |
| `proposal.accepted` | A client accepts a proposal |
| `customer.created` | A lead becomes a customer |
| `payment.success` | A payment is confirmed |

Check every request before using it. The signature is in `x-so-signature`, the time in `x-so-timestamp`:

```js
const expected = crypto.createHmac("sha256", SECRET).update(`${timestamp}.${rawBody}`).digest("hex");
// Refuse it if the signatures differ, or the timestamp is more than five minutes old.
```
