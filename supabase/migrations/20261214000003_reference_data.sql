-- Reference data every environment needs. Editable content is seeded by scripts/migrate.ts.
insert into roles (id, name, description) values
  ('owner','Owner','Everything, including settings, team and billing'),
  ('admin','Administrator','Everything except changing the owner'),
  ('sales','Sales','Leads, appointments, proposals and customers'),
  ('editor','Editor','Website content only'),
  ('client','Client','Client portal only');

insert into permissions (id, description) values
  ('crm.read','View leads, pipeline, assessments, audits and appointments'),
  ('crm.write','Change leads, pipeline and appointments'),
  ('proposals.write','Create and edit proposals'),
  ('proposals.approve','Approve and send proposals'),
  ('customers.read','View customers, projects, subscriptions and tickets'),
  ('customers.write','Change customers, projects and tickets'),
  ('billing.read','View invoices, payments and revenue'),
  ('billing.write','Create invoices, payment links and subscriptions'),
  ('content.write','Create and edit website content and media'),
  ('content.approve','Approve client evidence for publication'),
  ('automation.read','View automation jobs and message logs'),
  ('automation.write','Change templates and sequences, approve and retry messages'),
  ('analytics.read','View analytics'),
  ('settings.write','Change settings, knowledge base, team and privacy requests');

insert into role_permissions (role_id, permission_id)
  select r.id, p.id from roles r cross join permissions p where r.id in ('owner','admin');
insert into role_permissions (role_id, permission_id)
  select 'sales', id from permissions where id in ('crm.read','crm.write','proposals.write','customers.read','customers.write','automation.read','analytics.read');
insert into role_permissions (role_id, permission_id)
  select 'editor', id from permissions where id in ('content.write');

insert into lead_sources (id, name, channel) values
  ('direct','Direct','direct'),
  ('google_organic','Google search','organic'),
  ('other_organic','Other search','organic'),
  ('ai_search','AI assistants','organic'),
  ('google_ads','Google Ads','paid'),
  ('meta_ads','Meta Ads','paid'),
  ('linkedin','LinkedIn','social'),
  ('social','Other social','social'),
  ('email','Email','email'),
  ('referral','Referral','referral'),
  ('offline','Event or offline','offline'),
  ('other','Other','other');
