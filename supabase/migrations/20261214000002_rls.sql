-- Row-level security. Deny by default: the public API roles get nothing, then the client portal
-- gets narrow, customer-scoped access. The application server connects as the owner for
-- admin and public-form work, and switches to `authenticated` for every portal query.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant usage on schema app to authenticated;

-- Security definer so the membership lookup does not recurse through its own policy.
create or replace function app.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from customer_users cu join users u on u.id = cu.user_id
    where cu.customer_id = cid and cu.user_id = auth.uid() and u.status = 'active'
  )
$$;
create or replace function app.project_customer(pid uuid) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select customer_id from projects where id = pid
$$;
create or replace function app.ticket_customer(tid uuid) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select customer_id from support_tickets where id = tid
$$;
revoke all on function app.is_member(uuid), app.project_customer(uuid), app.ticket_customer(uuid) from public;
grant execute on function app.is_member(uuid), app.project_customer(uuid), app.ticket_customer(uuid) to authenticated;

-- Reads
grant select (id, name, status, created_at) on customers to authenticated;
create policy portal_read on customers for select to authenticated using (app.is_member(id));

grant select (customer_id, user_id) on customer_users to authenticated;
create policy portal_read on customer_users for select to authenticated using (user_id = auth.uid());

grant select on projects to authenticated;
create policy portal_read on projects for select to authenticated using (app.is_member(customer_id));

grant select on project_milestones to authenticated;
create policy portal_read on project_milestones for select to authenticated using (app.is_member(app.project_customer(project_id)));

grant select on project_tasks to authenticated;
create policy portal_read on project_tasks for select to authenticated using (not is_internal and app.is_member(app.project_customer(project_id)));

grant select (id, customer_id, project_id, kind, title, filename, mime, size_bytes, storage_key, is_internal, created_at) on documents to authenticated;
create policy portal_read on documents for select to authenticated using (not is_internal and app.is_member(customer_id));

grant select (id, customer_id, name, category, monthly_amount, status, started_on, renews_on, cancelled_on) on subscriptions to authenticated;
create policy portal_read on subscriptions for select to authenticated using (app.is_member(customer_id));

grant select on invoices to authenticated;
create policy portal_read on invoices for select to authenticated using (status <> 'draft' and app.is_member(customer_id));

grant select (id, customer_id, type, status, starts_at, ends_at, meeting_url) on appointments to authenticated;
create policy portal_read on appointments for select to authenticated using (customer_id is not null and app.is_member(customer_id));

grant select on support_tickets to authenticated;
create policy portal_read on support_tickets for select to authenticated using (app.is_member(customer_id));

grant select (id, ticket_id, author_label, body, is_internal, created_at) on ticket_messages to authenticated;
create policy portal_read on ticket_messages for select to authenticated using (not is_internal and app.is_member(app.ticket_customer(ticket_id)));

grant select on onboarding_submissions to authenticated;
create policy portal_read on onboarding_submissions for select to authenticated using (app.is_member(customer_id));

-- Writes a client may make
grant insert (customer_id, data, submitted_at), update (data, submitted_at) on onboarding_submissions to authenticated;
create policy portal_insert on onboarding_submissions for insert to authenticated with check (app.is_member(customer_id));
create policy portal_update on onboarding_submissions for update to authenticated using (app.is_member(customer_id)) with check (app.is_member(customer_id));

grant update (status) on project_tasks to authenticated;
create policy portal_update on project_tasks for update to authenticated
  using (owner = 'client' and not is_internal and app.is_member(app.project_customer(project_id)))
  with check (owner = 'client' and not is_internal and app.is_member(app.project_customer(project_id)));

grant insert (customer_id, opened_by, subject) on support_tickets to authenticated;
grant usage on sequence ticket_ref_seq to authenticated;
create policy portal_insert on support_tickets for insert to authenticated with check (app.is_member(customer_id) and opened_by = auth.uid());

grant insert (ticket_id, author_id, author_label, body) on ticket_messages to authenticated;
create policy portal_insert on ticket_messages for insert to authenticated
  with check (not is_internal and author_id = auth.uid() and app.is_member(app.ticket_customer(ticket_id)));
