# Testing

| Command | Covers |
|---|---|
| `npm run typecheck` | Types |
| `npm run lint` | Code rules |
| `npm test` | Rules, and the server against a fresh in-memory PostgreSQL |
| `npm run test:e2e` | The whole site in Chrome |

## What each part checks

**Rules (`tests/unit`)**: assessment scores, calculator, lead scoring, sequence timing, quiet hours, slots and time zones, blocked private addresses, signatures, output safety for the assistant.

**Server (`tests/integration`)**: new and duplicate leads, consent and opt-out, sequence start and stop, booking conflicts, paid booking holds, payment amount and repeat webhooks, invoices, proposals, permissions, row-level security between clients, data export and erasure.

**Browser (`tests/e2e`)**:

| File | Checks |
|---|---|
| `public-pages` | Every page in the sitemap at three widths: no overflow, no errors, no broken links, accessibility |
| `admin-pages` | Every admin page and a first record |
| `permissions` | Each role sees only what it should |
| `portal` | A client can't open another client's records |
| `journey` | Enquiry → lead → proposal → approval → acceptance → onboarding → test payment |
| `tools` | Assessments, calculator, booking, moving, cancelling, the assistant |

## Running browser tests

Google Chrome must be installed. Load the sample data first.

```bash
npm run db:sample
npm run test:e2e
```

This uses a running dev server or starts one. To test the real production build instead, build it, start it with the local database on another port, and pass the address:

```bash
npm run build
```

```bash
LOCAL_DB=1 npx next start -p 3101
```

```bash
BASE_URL=http://localhost:3101 npm run test:e2e
```

Never point the tests at the live site. They create leads and bookings.

`npm run db:sample:remove` clears what the tests created.

## What automated tests don't cover

Do these by hand on staging:

- Real sending, calendar, payment and AI accounts
- Setting up an authenticator with the real Supabase project
- A website audit of a real site
- Safari and Firefox
- A screen reader. Automated checks find only part of accessibility problems
- Core Web Vitals from real visitors, in Search Console after a few weeks live
