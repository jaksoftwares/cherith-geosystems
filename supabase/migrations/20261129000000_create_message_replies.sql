-- Stores replies sent to leads from the admin Inbox.
-- Read and written by app/admin/inbox/actions.ts (getMessageReplies, replyToLead).

create table if not exists public.message_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  message_type text not null check (
    message_type in ('General Inquiry', 'Survey Request', 'Quote Request', 'Consultation')
  ),
  reply_text text not null,
  sent_to text not null,
  sent_by uuid references auth.users (id) default auth.uid(),
  sent_at timestamptz not null default now()
);

create index if not exists idx_message_replies_message_id
  on public.message_replies (message_id, sent_at);

alter table public.message_replies enable row level security;

drop policy if exists "Admin manage message replies" on public.message_replies;
create policy "Admin manage message replies"
  on public.message_replies
  for all
  using (public.is_admin())
  with check (public.is_admin());
