# Setup

## On your computer

Follow the three commands in the [README](README.md). The test database lives in `.data/` and is created the first time the site starts. Only one program can use it at a time, so stop the dev server before running a `db:` command.

To use settings locally, copy `.env.example` to `.env.local`. Every variable is explained there.

## Connect Supabase

Do this once for staging and once for production, as two separate Supabase projects.

1. Create a project at supabase.com. Choose the Mumbai region (`ap-south-1`).
2. Put these in `.env.local` for now. They go into the hosting settings later.
   - `DATABASE_URL`: Connect → Transaction pooler
   - `DATABASE_CA_CERT`: Database settings → SSL certificate. Without it the connection is encrypted, but the server's identity isn't checked
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Project settings → API
   - `APP_SECRET`: run `openssl rand -base64 48`
   - `NEXT_PUBLIC_SITE_URL`: the address for that site
3. Create the tables and starting content:

   ```bash
   npm run db:migrate
   ```

   Run this from the computer that has `db/private/drafts.json`. That file holds unconfirmed case studies, portfolio names and your monthly target. Git ignores it because the repository is public, so keep your own backup.

4. In Supabase → Storage, create a bucket named `platform`. Keep it **private**.
5. In Supabase → Authentication:
   - Turn off public sign-ups. Accounts are created by invitation only.
   - Set Site URL to your website address.
   - Turn on multi-factor authentication with an authenticator app (TOTP).
6. Create the owner account. It prints a private link where you choose the password.

   ```bash
   npm run db:owner -- you@example.com "Your Name"
   ```

7. Sign in at `/login`. Staff are asked to set up an authenticator app the first time. Keep a second device registered, or you could lock yourself out.

## First hour in the admin

| Where | What to check |
|---|---|
| Settings → Website | Company details, GSTIN, phone, social links |
| Settings → Booking | Days, hours, notice, length and fee |
| Settings → Goals and billing | Monthly target, GST rate, payment terms |
| Settings → Lead scoring | Points for budget, authority, need, urgency and fit |
| More content → Packages | Prices, inclusions and limits |
| Testimonials, Case studies, Portfolio | Replace drafts with verified facts. Publish only with permission |
| Settings → Integrations | What is connected and what still needs a key |

## Roles

| Role | Can do |
|---|---|
| Owner, Admin | Everything |
| Sales | Leads, appointments, proposal drafts, customers, reports. Can't approve proposals, see billing or change settings |
| Editor | Website content drafts only |
| Client | Their own company in the portal |

Invite people from Settings → Team. Invite a client from their customer page.

## Troubleshooting

| You see | Do this |
|---|---|
| "The local database is in use by process …" | Stop the dev server, then run the command again |
| A new page shows 404 in development | Stop the server, delete `.next`, start again |
| `/api/health` says `APP_SECRET is missing` | Add it in the hosting settings and redeploy |
| "Sign-in isn't open yet" | The three Supabase keys or `DATABASE_URL` are missing |
| "Too many attempts" when signing in | Wait 15 minutes. The limit is 8 tries per address |
| Lost authenticator | In Supabase → Authentication → Users, remove that person's factor. They set up a new one at the next sign-in |
| Messages say "Simulated" | Expected until `OUTBOUND_ENABLED=true` and the provider's keys are set |
| Times look wrong | Times are stored in UTC and shown in India time. Visitors can switch to their own when booking |
