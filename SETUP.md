# Setup

## On your computer

Follow the three commands in the [README](README.md). The test database lives in `.data/` and is created the first time the site starts. Only one program can use it at a time, so stop the dev server before running a `db:` command.

To use settings locally, copy `.env.example` to `.env.local`. Every variable is explained there.

## Connect Supabase

The free plan is enough to start. Its limits are in [DEPLOYMENT.md](DEPLOYMENT.md#staying-on-free-plans).

1. Create a project at supabase.com in the Mumbai region (`ap-south-1`).
2. In Authentication → Sign In / Providers, turn off "Allow new users to sign up". In URL Configuration, set the Site URL to your website address. In Multi-Factor, check that TOTP is enabled.
3. In Storage, create a bucket named `platform`. Keep it **private**.
4. Enter the keys. The command hides what you paste, checks that each one works and saves them to `.env.live`, which Git ignores.

   ```bash
   npm run live:keys
   ```

   It asks for the Transaction pooler connection string and database password (Connect), then the publishable key and the secret key (Project settings → API keys).

5. Create the tables and starting content:

   ```bash
   npm run live:migrate
   ```

   Run this from the computer that has `db/private/drafts.json`. That file holds unconfirmed case studies, portfolio names and your monthly target. Git ignores it because the repository is public, so keep your own backup.

6. Add the same settings in Vercel → Settings → Environment Variables → **Production**. `live:keys` leaves them on your clipboard, and Vercel accepts them all in one paste. Redeploy.
7. Create the owner account. It prints a private link where you choose the password.

   ```bash
   npm run live:owner -- you@example.com "Your Name"
   ```

8. Sign in at `/login`. Staff set up an authenticator app the first time. Add a second device, or you could lock yourself out.

Don't put `DATABASE_URL` in `.env.local`. Your local site would then read and change the live database.

Optional: `DATABASE_CA_CERT` (Database settings → SSL certificate) makes the website check the database server's identity. Without it the connection is still encrypted.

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
