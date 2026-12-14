# swapnilonline.com

The website, CRM and client portal for Swapnil Shiwalay, Digital Business Strategist and AI Growth Consultant, and Shiwalay Digital Pvt. Ltd.

| Part | Address | For |
|---|---|---|
| Public website | `/` | Business owners: services, industries, articles, free tools, booking |
| Admin | `/admin` | The founder and team: leads, proposals, customers, money, content, settings |
| Client portal | `/portal` | Customers: progress, documents, invoices, support |
| Earlier solopreneur pages | `/fit`, `/program`, `/call`, `/blog` | Kept as they were. See [docs/solopreneur-funnel.md](docs/solopreneur-funnel.md) |

## Start it on your computer

You need Node.js 22 or newer. No accounts, keys or paid services.

```bash
npm install
npm run db:sample
npm run dev
```

Open http://localhost:3000. Sign in at `/login` with an account from `db/local/dev-accounts.json`. Those accounts exist only in the local test database.

`db:sample` adds invented businesses, all named "Example …", so the admin has something to show. Each is marked **Sample**. Remove them with `npm run db:sample:remove`.

## What is safe by default

- No email or WhatsApp message leaves the system until `OUTBOUND_ENABLED=true`. Until then each one is saved in the message log as "Simulated".
- Razorpay live keys are ignored until `PAYMENTS_LIVE=true`.
- Unverified case studies, testimonials and portfolio items are drafts. The admin refuses to publish placeholder text.
- A proposal can't be sent until the owner or an admin approves it.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build, and run it |
| `npm test` | Rules and database tests |
| `npm run test:e2e` | Browser tests |
| `npm run typecheck`, `npm run lint` | Code checks |
| `npm run live:keys` | Enter and check the live site's Supabase keys |
| `npm run live:migrate` | Apply database changes to the live site |
| `npm run live:owner -- you@example.com "Your Name"` | Create the first owner account on the live site |
| `npm run db:sample`, `npm run db:sample:remove` | Add or remove sample records |
| `npm run db:reset` | Delete the local database. It never touches a remote one |

## Guides

- [SETUP.md](SETUP.md): connect Supabase and create your account
- [DEPLOYMENT.md](DEPLOYMENT.md): staging, going live, backups, costs, rollback
- [INTEGRATIONS.md](INTEGRATIONS.md): email, WhatsApp, calendar, payments, AI, n8n
- [CONTENT_GUIDE.md](CONTENT_GUIDE.md): edit the website, and 30 article ideas
- [AUTOMATION_GUIDE.md](AUTOMATION_GUIDE.md): follow-up messages, consent and approvals
- [ARCHITECTURE.md](ARCHITECTURE.md): how the code is organised
- [DATABASE.md](DATABASE.md): tables, access rules, migrations
- [TESTING.md](TESTING.md): what is tested and how to run it
