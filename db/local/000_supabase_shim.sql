-- Local development only. Supabase provides these objects in staging and production;
-- the embedded database needs them so the same migrations and RLS policies run unchanged.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

-- Password, MFA and session storage for local sign-in. Supabase Auth replaces all of this in production.
create schema if not exists local_auth;
create table if not exists local_auth.credentials (
  user_id uuid primary key,
  password_hash text not null,
  totp_secret text,
  totp_confirmed_at timestamptz
);
create table if not exists local_auth.sessions (
  token_hash text primary key,
  user_id uuid not null,
  aal smallint not null default 1,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
