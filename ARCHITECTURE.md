# Architecture

One Next.js application and one PostgreSQL database. There are no separate services to run, which keeps cost and upkeep low for a single founder.

```
Browser ── Next.js on Vercel (Mumbai) ── PostgreSQL, sign-in and files (Supabase)
                     ├── Resend, WhatsApp Cloud API
                     ├── Google Calendar, Razorpay
                     ├── PageSpeed Insights, AI provider
                     └── n8n, through signed events
```

## Folders

| Folder | Holds |
|---|---|
| `app/(site)` | Public pages |
| `app/(auth)` | Sign-in, authenticator, passwords |
| `app/(admin)/admin` | Admin pages. Each folder keeps its own `actions.ts` |
| `app/(portal)/portal` | Client pages |
| `app/api` | Public forms, webhooks, scheduler, PDFs, downloads |
| `components` | Interface parts |
| `content` | Default website copy, articles, templates and assistant facts |
| `lib` | Pure rules with no database: scoring, calculator, slots, sequence timing |
| `server` | Everything that needs the database or a secret. It can't be imported into browser code |
| `server/integrations` | One small adapter per outside service |
| `supabase/migrations` | Database changes, in order |
| `scripts` | Database commands and sample data |
| `tests` | Unit, integration and browser tests |

## Decisions worth knowing

**Plain SQL.** Queries are parameterised SQL through one small driver. Production uses PostgreSQL. Local work uses PGlite, the same database engine inside Node, so the rules and constraints tested locally are the real ones.

**Works with nothing connected.** With no database, the public site still builds and runs from `content/`. Enquiries go to the founder by email or the existing lead sheet. If neither is set, the form says so and gives an address to write to.

**Two layers of access control.** Every admin page and action checks a named permission on the server. Client pages also query as the signed-in person under row-level security, so a mistake in a page can't show another client's records.

**Scores come from fixed rules.** Assessments, lead scores and audit checks never depend on AI. AI only rewrites wording, and its output is checked and labelled. A person approves every proposal.

**Money comes from records.** Monthly recurring revenue is the sum of active subscriptions. Revenue is the sum of paid payments. Sample rows are left out once real leads exist, and are always labelled.

**Private pages are made per request.** The admin, portal and sign-in layouts set `force-dynamic`. Don't remove it: a build without a database would otherwise save the sign-in redirect as a fixed page for everyone.

## Security

- Passwords and sessions: Supabase Auth. Staff need an authenticator app. Local test accounts work only on the local database.
- Public forms: same-origin check, size limit, rate limit, bot trap, optional Turnstile, validation.
- Webhooks: signature checked before the body is used, and each event is processed once.
- Payments: the amount is checked against our own record. A browser redirect never marks anything as paid.
- Files: type checked by content as well as name, 4 MB limit, private storage, access checked on every download.
- Website audits: only public addresses are fetched. Private networks are refused, including after a redirect.
- IP addresses are stored as keyed hashes. Analytics accepts a fixed list of events and properties, with no personal details.
- Sensitive admin changes are recorded in Settings → Change history. Errors are in Settings → Errors.
- One-time password links are never stored in the message log.

## Known limits

- Inline scripts are allowed by the content security policy, because static pages can't carry a per-request nonce.
- One company, one calendar and one currency (INR).
- The scheduler does up to 100 messages per run. Run it more often before growing beyond that.
