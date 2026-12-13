-- swapnilonline.com platform: core schema.
-- Conventions: uuid keys, timestamptz, INR amounts as numeric(14,2), soft delete on leads only.
-- Status columns are text with check constraints so they can be extended in a one-line migration.

create schema if not exists app;

create or replace function app.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── People and access ─────────────────────────
create table roles (
  id text primary key,
  name text not null,
  description text not null default ''
);
create table permissions (
  id text primary key,
  description text not null default ''
);
create table role_permissions (
  role_id text not null references roles(id) on delete cascade,
  permission_id text not null references permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);
-- In production users.id equals the Supabase Auth user id.
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  full_name text not null default '',
  role_id text not null default 'client' references roles(id),
  status text not null default 'active' check (status in ('active','invited','disabled')),
  mfa_required boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email)
);
create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
  phone text,
  job_title text,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Media ─────────────────────────
create table media_assets (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  mime text not null,
  size_bytes integer not null check (size_bytes >= 0),
  alt text not null default '',
  storage_key text not null unique,
  is_public boolean not null default false,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── CRM ─────────────────────────
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,
  website text,
  company_size text,
  turnover_range text,
  location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index companies_name_idx on companies (lower(name));

create table contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  name text not null default '',
  email text,
  phone text,
  job_title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contacts_company_idx on contacts (company_id);
create index contacts_email_idx on contacts (email);

create table lead_sources (
  id text primary key,
  name text not null,
  channel text not null default 'other' check (channel in ('organic','paid','referral','social','direct','email','offline','other'))
);
create table marketing_spend (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references lead_sources(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(14,2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  unique (source_id, month)
);

create sequence lead_ref_seq start 1001;
create table leads (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'L-' || nextval('lead_ref_seq'),
  company_id uuid references companies(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  name text not null default '',
  business_name text not null default '',
  email text check (email = lower(email)),
  phone text,
  job_title text,
  industry text,
  company_size text,
  turnover_range text,
  website text,
  location text,
  service_interest text[] not null default '{}',
  marketing_budget text,
  timeline text,
  is_decision_maker boolean,
  challenge text,
  desired_outcome text,
  source_id text references lead_sources(id) on delete set null,
  entry_point text not null default 'manual',
  first_touch jsonb not null default '{}',
  last_touch jsonb not null default '{}',
  assessment_score smallint check (assessment_score between 0 and 100),
  qualification_score smallint not null default 0 check (qualification_score between 0 and 100),
  qualification_class text not null default 'educational' check (qualification_class in ('high_priority','qualified','nurture','educational')),
  score_is_manual boolean not null default false,
  assigned_to uuid references users(id) on delete set null,
  deal_value numeric(14,2) check (deal_value >= 0),
  stage text not null default 'new' check (stage in ('new','assessment_completed','contact_attempted','qualified','consultation_booked','consultation_completed','proposal_sent','negotiation','won','lost','long_term_nurture')),
  stage_changed_at timestamptz not null default now(),
  lost_reason text,
  follow_up_at timestamptz,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (email is not null or phone is not null or entry_point = 'manual')
);
create unique index leads_email_active_idx on leads (email) where deleted_at is null and email is not null;
create index leads_phone_idx on leads (phone) where deleted_at is null;
create index leads_stage_idx on leads (stage) where deleted_at is null;
create index leads_created_idx on leads (created_at desc);
create index leads_follow_up_idx on leads (follow_up_at) where follow_up_at is not null and deleted_at is null;

create table lead_scores (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  total smallint not null check (total between 0 and 100),
  breakdown jsonb not null,
  rules_version text not null,
  is_manual boolean not null default false,
  reason text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index lead_scores_lead_idx on lead_scores (lead_id, created_at desc);

create table lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  actor_id uuid references users(id) on delete set null,
  type text not null,
  summary text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index lead_activities_lead_idx on lead_activities (lead_id, created_at desc);

create table lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  body text not null,
  kind text not null default 'note' check (kind in ('note','meeting','requirement','negotiation')),
  created_at timestamptz not null default now()
);
create index lead_notes_lead_idx on lead_notes (lead_id, created_at desc);

-- Append-only ledger: the latest row per address, channel and purpose is the current state.
create table consents (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  address text not null,
  channel text not null check (channel in ('email','whatsapp')),
  purpose text not null default 'marketing' check (purpose in ('marketing','service')),
  status text not null check (status in ('granted','withdrawn')),
  wording text not null default '',
  source text not null default '',
  ip_hash text,
  created_at timestamptz not null default clock_timestamp()
);
create index consents_lookup_idx on consents (address, channel, purpose, created_at desc);

create table suppressions (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email','whatsapp')),
  address text not null,
  reason text not null check (reason in ('unsubscribed','bounced','complained','manual','deleted')),
  created_at timestamptz not null default now(),
  unique (channel, address)
);

-- ───────────────────────── Diagnostics ─────────────────────────
create table assessments (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  kind text not null default 'health' check (kind in ('health','ai_readiness')),
  lead_id uuid references leads(id) on delete set null,
  status text not null default 'started' check (status in ('started','completed')),
  first_touch jsonb not null default '{}',
  last_touch jsonb not null default '{}',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index assessments_lead_idx on assessments (lead_id);
create index assessments_created_idx on assessments (created_at desc);

-- Mirror of the questions defined in lib/assessment, kept in sync on migrate, so answers have a real foreign key.
create table assessment_questions (
  id text primary key,
  kind text not null,
  position smallint not null,
  category text,
  prompt text not null,
  type text not null,
  options jsonb not null default '[]',
  active boolean not null default true
);
create table assessment_answers (
  assessment_id uuid not null references assessments(id) on delete cascade,
  question_id text not null references assessment_questions(id),
  value jsonb not null,
  primary key (assessment_id, question_id)
);
create table assessment_results (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null unique references assessments(id) on delete cascade,
  total smallint not null check (total between 0 and 100),
  band text not null,
  categories jsonb not null,
  opportunities jsonb not null,
  narrative jsonb,
  rules_version text not null,
  created_at timestamptz not null default now()
);

create table website_audits (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  lead_id uuid references leads(id) on delete set null,
  url text not null,
  final_url text,
  status text not null default 'running' check (status in ('running','completed','failed')),
  measurements jsonb not null default '{}',
  observations jsonb not null default '[]',
  manual_review jsonb not null default '{}',
  error text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index website_audits_lead_idx on website_audits (lead_id);
create index website_audits_created_idx on website_audits (created_at desc);

-- ───────────────────────── Commercial ─────────────────────────
create table services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_title text not null default '',
  outcome text not null default '',
  summary text not null default '',
  content jsonb not null default '{}',
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pricing_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (kind in ('retainer','care','consultation')),
  category text not null default 'consulting' check (category in ('consulting','automation','care','other')),
  name text not null,
  tagline text not null default '',
  price numeric(14,2) not null check (price >= 0),
  setup_fee numeric(14,2) not null default 0 check (setup_fee >= 0),
  includes jsonb not null default '[]',
  limits jsonb not null default '[]',
  excludes jsonb not null default '[]',
  support text not null default '',
  highlight text not null default '',
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  name text not null,
  value numeric(14,2) not null default 0,
  status text not null default 'open' check (status in ('open','won','lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index opportunities_lead_idx on opportunities (lead_id);

create sequence proposal_ref_seq start 101;
create table proposals (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'P-' || nextval('proposal_ref_seq'),
  token text not null unique,
  lead_id uuid not null references leads(id) on delete cascade,
  opportunity_id uuid references opportunities(id) on delete set null,
  title text not null,
  status text not null default 'draft' check (status in ('draft','approved','sent','viewed','negotiation','accepted','declined','expired')),
  content jsonb not null default '{}',
  gst_rate numeric(5,2) not null default 18 check (gst_rate >= 0),
  one_time_total numeric(14,2) not null default 0,
  monthly_total numeric(14,2) not null default 0,
  valid_until date,
  ai_assisted boolean not null default false,
  created_by uuid references users(id) on delete set null,
  approved_by uuid references users(id) on delete set null,
  approved_at timestamptz,
  sent_at timestamptz,
  viewed_at timestamptz,
  decided_at timestamptz,
  decided_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Nothing reaches a customer until a person has approved it.
  constraint proposal_needs_approval check (status = 'draft' or approved_at is not null)
);
create index proposals_lead_idx on proposals (lead_id);
create index proposals_status_idx on proposals (status);

create table proposal_items (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  package_id uuid references pricing_packages(id) on delete set null,
  description text not null,
  kind text not null check (kind in ('one_time','monthly')),
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  position smallint not null default 0
);
create index proposal_items_proposal_idx on proposal_items (proposal_id);

-- ───────────────────────── Customers and delivery ─────────────────────────
create table customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  lead_id uuid unique references leads(id) on delete set null,
  name text not null,
  email text,
  phone text,
  gstin text,
  billing_address text,
  status text not null default 'onboarding' check (status in ('onboarding','active','paused','churned')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table customer_users (
  customer_id uuid not null references customers(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, user_id)
);
create index customer_users_user_idx on customer_users (user_id);

create table onboarding_submissions (
  customer_id uuid primary key references customers(id) on delete cascade,
  data jsonb not null default '{}',
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  name text not null,
  summary text not null default '',
  status text not null default 'planned' check (status in ('planned','active','on_hold','completed')),
  starts_on date,
  due_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_customer_idx on projects (customer_id);

create table project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  due_on date,
  completed_at timestamptz,
  position smallint not null default 0
);
create index project_milestones_project_idx on project_milestones (project_id);

create table project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  owner text not null default 'team' check (owner in ('team','client')),
  status text not null default 'todo' check (status in ('todo','doing','done')),
  is_internal boolean not null default false,
  due_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_tasks_project_idx on project_tasks (project_id);

create table documents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  kind text not null default 'document' check (kind in ('document','report','contract','brand')),
  title text not null,
  filename text not null,
  mime text not null,
  size_bytes integer not null,
  storage_key text not null unique,
  is_internal boolean not null default false,
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index documents_customer_idx on documents (customer_id);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  package_id uuid references pricing_packages(id) on delete set null,
  name text not null,
  category text not null default 'consulting' check (category in ('consulting','automation','care','other')),
  monthly_amount numeric(14,2) not null check (monthly_amount >= 0),
  status text not null default 'active' check (status in ('active','paused','cancelled')),
  started_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  renews_on date,
  next_invoice_on date,
  cancelled_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_customer_idx on subscriptions (customer_id);
create index subscriptions_status_idx on subscriptions (status);

create sequence invoice_ref_seq start 1;
create table invoices (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'SD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('invoice_ref_seq')::text, 4, '0'),
  customer_id uuid not null references customers(id) on delete restrict,
  subscription_id uuid references subscriptions(id) on delete set null,
  proposal_id uuid references proposals(id) on delete set null,
  period date,
  status text not null default 'draft' check (status in ('draft','sent','paid','void')),
  issued_on date,
  due_on date,
  items jsonb not null default '[]',
  subtotal numeric(14,2) not null,
  gst_rate numeric(5,2) not null default 18,
  gst_amount numeric(14,2) not null,
  total numeric(14,2) not null,
  payment_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (abs(subtotal + gst_amount - total) < 0.01)
);
create index invoices_customer_idx on invoices (customer_id);
create index invoices_status_idx on invoices (status);
-- One invoice per subscription period, however many times the billing job runs.
create unique index invoices_subscription_period_idx on invoices (subscription_id, period) where subscription_id is not null and status <> 'void';

create sequence ticket_ref_seq start 101;
create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'T-' || nextval('ticket_ref_seq'),
  customer_id uuid not null references customers(id) on delete cascade,
  opened_by uuid references users(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open','waiting','resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_customer_idx on support_tickets (customer_id);
create table ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  author_label text not null default '',
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index ticket_messages_ticket_idx on ticket_messages (ticket_id, created_at);

-- ───────────────────────── Booking and payments ─────────────────────────
create table appointments (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  type text not null check (type in ('discovery','strategy','corporate')),
  status text not null default 'confirmed' check (status in ('requested','pending_payment','confirmed','completed','cancelled','no_show')),
  starts_at timestamptz,
  ends_at timestamptz,
  visitor_timezone text not null default 'Asia/Kolkata',
  answers jsonb not null default '{}',
  fee numeric(14,2) not null default 0,
  meeting_url text,
  calendar_event_id text,
  hold_expires_at timestamptz,
  outcome text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((starts_at is null) = (ends_at is null)),
  check (ends_at is null or ends_at > starts_at),
  check (status = 'requested' or status = 'cancelled' or starts_at is not null),
  -- The database, not the application, guarantees two people can never hold the same slot.
  constraint appointments_no_overlap exclude using gist (tstzrange(starts_at, ends_at) with &&)
    where (status in ('pending_payment','confirmed') and starts_at is not null)
);
create index appointments_starts_idx on appointments (starts_at);
create index appointments_lead_idx on appointments (lead_id);

create table availability_blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reason text not null default '',
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('consultation','invoice')),
  appointment_id uuid references appointments(id) on delete set null,
  invoice_id uuid references invoices(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  provider text not null check (provider in ('razorpay','manual','simulated')),
  provider_link_id text unique,
  provider_payment_id text unique,
  url text,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created','paid','failed','expired','refunded')),
  method text,
  is_sample boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_invoice_idx on payments (invoice_id);
create index payments_status_idx on payments (status, paid_at);

create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  type text not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ───────────────────────── Content ─────────────────────────
create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default ''
);
create table articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  body text not null default '',
  category_id uuid references categories(id) on delete set null,
  keywords text[] not null default '{}',
  related text[] not null default '{}',
  lead_magnet text not null default 'assessment' check (lead_magnet in ('assessment','calculator','audit','ai_readiness','none')),
  status text not null default 'draft' check (status in ('draft','published')),
  published_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or published_on is not null)
);
create index articles_status_idx on articles (status, published_on desc);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  role text not null default '',
  company text not null default '',
  body text not null,
  video_url text,
  source text not null default 'direct',
  source_url text,
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  approved_at timestamptz,
  approval_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonial_needs_approval check (status = 'draft' or approved_at is not null)
);

create table case_studies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  client_name text not null default '',
  industry text not null default '',
  challenge text not null default '',
  objectives jsonb not null default '[]',
  insight text not null default '',
  implementation jsonb not null default '[]',
  duration text not null default '',
  before_after jsonb not null default '[]',
  metrics jsonb not null default '[]',
  testimonial_id uuid references testimonials(id) on delete set null,
  service_slugs text[] not null default '{}',
  media_ids uuid[] not null default '{}',
  verification_notes text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  approved_at timestamptz,
  approved_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint case_study_needs_approval check (status = 'draft' or approved_at is not null)
);

create table portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  client_name text not null default '',
  industry text not null default '',
  summary text not null default '',
  url text,
  year smallint,
  media_id uuid references media_assets(id) on delete set null,
  logo_media_id uuid references media_assets(id) on delete set null,
  case_study_slug text,
  show_logo boolean not null default false,
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portfolio_needs_approval check (status = 'draft' or approved_at is not null)
);

create table career_milestones (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'career' check (kind in ('career','teaching','speaking')),
  year_label text not null,
  title text not null,
  body text not null default '',
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  kind text not null default 'checklist',
  content jsonb not null default '[]',
  file_path text,
  is_gated boolean not null default true,
  position smallint not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table downloads (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid references resources(id) on delete cascade,
  assessment_id uuid references assessments(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  created_at timestamptz not null default now()
);

create table site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Messaging and automation ─────────────────────────
create table email_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  category text not null check (category in ('marketing','transactional')),
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now()
);
create table whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  provider_name text not null default '',
  language text not null default 'en',
  category text not null default 'marketing' check (category in ('marketing','utility')),
  body text not null,
  approval text not null default 'not_submitted' check (approval in ('not_submitted','pending','approved','rejected')),
  updated_at timestamptz not null default now()
);
create table email_sequences (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  audience text not null default '',
  active boolean not null default true,
  requires_approval boolean not null default false,
  updated_at timestamptz not null default now()
);
create table email_sequence_steps (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references email_sequences(id) on delete cascade,
  day_offset smallint not null check (day_offset >= 0),
  channel text not null default 'email' check (channel in ('email','whatsapp')),
  template_key text not null,
  position smallint not null default 0,
  unique (sequence_id, day_offset, channel)
);
create table sequence_enrollments (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references email_sequences(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','stopped')),
  stop_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- A lead is nurtured by one sequence at a time.
create unique index sequence_enrollments_one_active_idx on sequence_enrollments (lead_id) where status = 'active';

create table automation_jobs (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  payload jsonb not null default '{}',
  lead_id uuid references leads(id) on delete cascade,
  enrollment_id uuid references sequence_enrollments(id) on delete cascade,
  run_at timestamptz not null default now(),
  status text not null default 'queued' check (status in ('queued','awaiting_approval','running','done','skipped','cancelled','failed')),
  attempts smallint not null default 0,
  last_error text,
  result text,
  dedupe_key text unique,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index automation_jobs_due_idx on automation_jobs (run_at) where status = 'queued';
create index automation_jobs_status_idx on automation_jobs (status, updated_at desc);

create table message_logs (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email','whatsapp')),
  direction text not null default 'out' check (direction in ('out','in')),
  category text not null default 'transactional' check (category in ('marketing','transactional')),
  address text not null,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  template_key text,
  subject text not null default '',
  body text not null default '',
  status text not null check (status in ('simulated','sent','delivered','opened','bounced','complained','failed','suppressed','received')),
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_logs_lead_idx on message_logs (lead_id, created_at desc);
create index message_logs_provider_idx on message_logs (provider_id);
create index message_logs_freq_idx on message_logs (address, category, created_at desc);

-- ───────────────────────── Assistant, operations, governance ─────────────────────────
create table knowledge_base (
  id uuid primary key default gen_random_uuid(),
  key text unique,
  title text not null,
  body text not null,
  source text not null default 'faq',
  href text,
  approved boolean not null default false,
  search tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, title), 'A') || setweight(to_tsvector('english'::regconfig, body), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index knowledge_base_search_idx on knowledge_base using gin (search);

create table assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  lead_id uuid references leads(id) on delete set null,
  messages jsonb not null default '[]',
  escalated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  due_on date,
  lead_id uuid references leads(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  done_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  body text not null default '',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_created_idx on notifications (created_at desc);

create table analytics_events (
  id bigint generated always as identity primary key,
  name text not null,
  visitor_id uuid,
  path text,
  first_touch jsonb not null default '{}',
  last_touch jsonb not null default '{}',
  props jsonb not null default '{}',
  lead_id uuid references leads(id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index analytics_events_name_idx on analytics_events (name, created_at desc);

create table data_requests (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('access','correction','deletion')),
  email text not null,
  details text not null default '',
  status text not null default 'received' check (status in ('received','identity_verified','completed','rejected')),
  verify_token_hash text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);

create table error_logs (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  message text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users(id) on delete set null,
  actor_label text not null default 'system',
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on audit_logs (created_at desc);
create index audit_logs_entity_idx on audit_logs (entity, entity_id);

-- updated_at triggers for every table that has the column.
do $$
declare t text;
begin
  for t in
    select c.table_name from information_schema.columns c
    join information_schema.tables x on x.table_schema = c.table_schema and x.table_name = c.table_name and x.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'updated_at'
  loop
    execute format('create trigger touch_updated_at before update on %I for each row execute function app.touch_updated_at()', t);
  end loop;
end $$;

-- History tables cannot be rewritten.
create or replace function app.forbid_change() returns trigger language plpgsql as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger audit_logs_append_only before update on audit_logs for each row
  when (old.action is distinct from new.action or old.meta is distinct from new.meta or old.entity_id is distinct from new.entity_id)
  execute function app.forbid_change();
