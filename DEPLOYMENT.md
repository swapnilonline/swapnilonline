# Deployment

Pushing to `main` on GitHub publishes the live website through Vercel. Pushing any other branch creates a preview site. Only push when you mean to publish.

## Staging first

1. Create a second Supabase project for staging and follow [SETUP.md](SETUP.md).
2. In Vercel → Settings → Environment Variables, add the staging values to the **Preview** environment only. Use a different `APP_SECRET` from production.
3. Keep `OUTBOUND_ENABLED=false`, `PAYMENTS_LIVE=false` and Razorpay **test** keys.
4. Set `NEXT_PUBLIC_SITE_URL` to the staging address.
5. Turn on Vercel's Deployment Protection, so search engines and strangers can't open the preview.
6. To load sample records, run `ALLOW_SAMPLE_DATA=true npm run db:sample` with the staging `DATABASE_URL`. Never do this on production.

## Going live

Two stages are possible. The first needs no new accounts.

**Stage A: the new public website only.** Deploy without `DATABASE_URL`. Pages, articles, the calculator and the contact form work. The assessment shows its result on screen, with no saved report. A booking arrives as a request without a time. Enquiries go to the existing lead sheet through `LEAD_WEBHOOK_URL`, by email, or both. The website audit, admin and portal stay closed and say so.

**Stage B: the full platform.**

1. Finish [SETUP.md](SETUP.md) for the production Supabase project.
2. Add the production values in Vercel. At least: `DATABASE_URL`, `DATABASE_CA_CERT`, `APP_SECRET`, `NEXT_PUBLIC_SITE_URL`, the three Supabase keys and `CRON_SECRET`.
3. Run `npm run live:migrate`, then `npm run live:owner` to create your account.
4. Deploy. Open `/api/health`. It should answer `{"ok":true,"database":"ok"}`.
5. Connect services one at a time from [INTEGRATIONS.md](INTEGRATIONS.md), testing each before the next.
6. Set `OUTBOUND_ENABLED=true` when email has been tested. Redeploy.
7. Set `PAYMENTS_LIVE=true` last, after a full test payment.

Variables take effect at the next deployment, not immediately.

## Before you publish

- [ ] Prices, limits and support hours confirmed
- [ ] GSTIN entered in Settings → Website
- [ ] Privacy notice, terms and refund policy reviewed by a lawyer
- [ ] Every case study, testimonial and portfolio item verified, with permission
- [ ] No sample records in the production database
- [ ] An enquiry sent from a phone arrives where you expect
- [ ] A test booking appears in the calendar
- [ ] Google Search Console: submit `/sitemap.xml` again

## The scheduler

`/api/cron/run` sends due messages, drafts monthly invoices, releases unpaid booking slots and expires old proposals. It accepts only requests that carry `CRON_SECRET`.

`vercel.json` runs it once a day at 9:00 am India time, which every Vercel plan allows. That is enough for nurture email and monthly invoices. It is **not** enough for appointment reminders, so use one of these, both free, before relying on them:

- **A free outside scheduler**, such as cron-job.org or your own n8n: call the address every 10 minutes with the header `Authorization: Bearer <CRON_SECRET>`.
- **By hand**: Admin → Automation → Run due jobs now.

A run can overlap another safely. Each job is claimed by one run only.

## Backups

- Supabase's free plan has **no automatic backups**. The copy you make is the only one.
- Once a week, keep your own copy somewhere outside Supabase. Use the direct connection address, not the pooler:

  ```bash
  pg_dump "$DIRECT_DATABASE_URL" --format=custom --no-owner --file=swapnilonline-backup.dump
  ```

- The file contains personal data. Encrypt it, and delete old copies.
- Uploaded files are in the `platform` storage bucket and are **not** part of a database backup. Copy them separately.
- Twice a year, restore a copy into a spare project with `pg_restore` and sign in to it. A backup you haven't restored is a guess.

## Rolling back

- **Website**: Vercel → Deployments → choose the last good one → Promote.
- **Database**: migrations only move forward. Fix a bad one with a new migration. Restore a backup only if data was damaged.

## Monitoring

- `/api/health`: point a free uptime checker at it.
- Settings → Errors: problems the code caught, with personal details removed.
- Automation: failed jobs, with a retry button.

## Staying on free plans

Everything here is meant to run on free plans. Their limits change, so check them now and then.

| Service | Limit that matters | What to do |
|---|---|---|
| Supabase | Pauses a project after about a week with little activity | The daily scheduler uses the database. If it still pauses, restore it from the dashboard |
| Supabase | No automatic backups | Make a copy each week, as described above |
| Supabase | 500 MB database, 1 GB files | Plenty for thousands of leads. Keep large files in Google Drive |
| Vercel | Scheduler once a day. Its terms limit the free plan to certain uses | Read the current terms for business websites. If it doesn't fit, the site can move to another Node.js host |
| ZeptoMail | The first 10,000 emails, until the credit expires | Paid after that. Don't turn on Auto top-up |
| Resend | A daily and monthly sending allowance | Fine for this volume of follow-up email |
| AI provider | Usually paid per use | Leave it off. The assistant answers from approved text at no cost |
| WhatsApp | Meta charges for most templates | Leave it off, and use the free WhatsApp button |
| Razorpay | A fee on each payment | Nothing is charged until you are paid |

## What it costs each month

Check current prices before budgeting. They change.

| Item | Needed | Notes |
|---|---|---|
| Vercel hosting | Yes | The free plan has limits. Check that its terms allow business use |
| Supabase database | Yes for the CRM | Free plan |
| Domain | Yes | Yearly |
| ZeptoMail | Yes to send confirmations and reports, unless Resend does it | First credit free, then paid |
| Resend email | Yes to send follow-up sequences | Has a free allowance |
| Razorpay | To take payments | A percentage of each payment, no fixed fee on standard plans |
| WhatsApp | Optional | Meta charges per message, by type |
| AI provider | Optional | Pay per use. Set a spending limit with the provider |
| n8n | Optional | Hosted plan or your own server |
| Google Calendar, Analytics, Search Console, PageSpeed, Turnstile | Optional | No charge at normal use |
