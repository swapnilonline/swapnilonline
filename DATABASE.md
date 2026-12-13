# Database

PostgreSQL. The changes live in `supabase/migrations` and run in filename order. `app.migrations` records what has run.

| File | Contents |
|---|---|
| `…001_core.sql` | Tables, constraints, indexes |
| `…002_rls.sql` | Row-level security |
| `…003_reference_data.sql` | Roles, permissions, lead sources, starting settings |

## Tables by area

| Area | Tables |
|---|---|
| People and access | `roles` `permissions` `role_permissions` `users` `profiles` |
| CRM | `companies` `contacts` `leads` `lead_sources` `lead_scores` `lead_activities` `lead_notes` `tasks` `opportunities` `marketing_spend` |
| Diagnostics | `assessments` `assessment_questions` `assessment_answers` `assessment_results` `website_audits` `downloads` |
| Sales | `appointments` `availability_blocks` `proposals` `proposal_items` |
| Delivery | `customers` `customer_users` `onboarding_submissions` `projects` `project_milestones` `project_tasks` `documents` `support_tickets` `ticket_messages` |
| Money | `pricing_packages` `subscriptions` `invoices` `payments` |
| Messaging | `email_templates` `whatsapp_templates` `email_sequences` `email_sequence_steps` `sequence_enrollments` `automation_jobs` `message_logs` `consents` `suppressions` |
| Website | `articles` `categories` `services` `case_studies` `portfolio_projects` `testimonials` `career_milestones` `resources` `media_assets` `site_settings` |
| Assistant | `knowledge_base` `assistant_conversations` |
| Operations | `analytics_events` `notifications` `audit_logs` `error_logs` `webhook_events` `rate_limits` `data_requests` |

## Rules the database enforces

- One open lead per email address, even when two forms arrive together.
- Two confirmed or held meetings can't overlap.
- A payment or webhook event is recorded once, however often it is delivered.
- A lead can run only one nurture sequence at a time.
- A client can read only the companies they belong to. Everything is denied unless a policy allows it.

## Changing the database

1. Add a new file in `supabase/migrations`, named with a later date than the last.
2. Run `npm test`. It builds a fresh database from every migration.
3. Run `npm run db:migrate` against staging, then production.

Never edit a migration that has already run. Amounts are whole rupees. Times are stored in UTC, and dates are compared in India time.

## Sample rows

Sample records have `is_sample = true`. `npm run db:sample:remove` deletes them, along with anything using an `@sample.test` address.

## How long records are kept

| Record | Kept for |
|---|---|
| Unfinished assessments with no contact details | 30 days |
| Assistant conversations | 90 days |
| Rate-limit counters | 2 days |
| Enquiries with no contact for 24 months | Listed in Settings → Privacy for a person to decide |
| Customer and invoice records | Not deleted automatically. Ask your accountant for the required period |

Confirm these periods with your legal adviser, and keep the privacy notice in step.
