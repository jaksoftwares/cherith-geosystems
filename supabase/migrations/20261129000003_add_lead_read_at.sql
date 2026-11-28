-- Separate "has an admin read this?" from the workflow status.
-- Opening a lead in the Inbox sets read_at; the status (New / Processing /
-- Resolved) is now only changed by the admin on purpose.

alter table public.contacts        add column if not exists read_at timestamptz;
alter table public.survey_requests add column if not exists read_at timestamptz;
alter table public.quote_requests  add column if not exists read_at timestamptz;
alter table public.consultations   add column if not exists read_at timestamptz;

-- Leads already moved past "New" have clearly been seen.
update public.contacts        set read_at = created_at where read_at is null and status <> 'New';
update public.survey_requests set read_at = created_at where read_at is null and status <> 'New';
update public.quote_requests  set read_at = created_at where read_at is null and status <> 'New';
update public.consultations   set read_at = created_at where read_at is null and status <> 'New';

create index if not exists idx_contacts_unread        on public.contacts (created_at desc)        where read_at is null;
create index if not exists idx_survey_requests_unread on public.survey_requests (created_at desc) where read_at is null;
create index if not exists idx_quote_requests_unread  on public.quote_requests (created_at desc)  where read_at is null;
create index if not exists idx_consultations_unread   on public.consultations (created_at desc)   where read_at is null;
