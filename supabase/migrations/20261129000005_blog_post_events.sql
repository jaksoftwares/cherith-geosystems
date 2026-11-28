-- Reader activity on blog posts: views, finished reads and shares.
--
-- Privacy: no IP addresses or personal data. Each browser gets a random id
-- (stored in its localStorage) so unique readers can be counted.
--
-- The public can't write to the table directly; they call
-- record_blog_event(), which validates input, only accepts live posts, and
-- ignores repeat views/reads from the same browser within 30 minutes.

create table if not exists public.blog_post_events (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.blog_posts (id) on delete cascade,
  event text not null check (event in ('view', 'read', 'share')),
  channel text,      -- share target: whatsapp, facebook, linkedin, x, email, copy, native
  source text,       -- where the reader came from: utm_source or referrer host
  visitor_id text,   -- random per-browser id
  created_at timestamptz not null default now()
);

create index if not exists idx_blog_post_events_post_time on public.blog_post_events (post_id, created_at desc);
create index if not exists idx_blog_post_events_dedupe on public.blog_post_events (post_id, visitor_id, event, created_at desc);

alter table public.blog_post_events enable row level security;

drop policy if exists "Admin read blog events" on public.blog_post_events;
create policy "Admin read blog events" on public.blog_post_events for select using (public.is_admin());
drop policy if exists "Admin delete blog events" on public.blog_post_events;
create policy "Admin delete blog events" on public.blog_post_events for delete using (public.is_admin());

create or replace function public.record_blog_event(
  p_slug text,
  p_event text,
  p_channel text default null,
  p_source text default null,
  p_visitor text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_id uuid;
  v_channel text := nullif(left(lower(coalesce(p_channel, '')), 20), '');
  v_source  text := nullif(left(lower(coalesce(p_source, '')), 80), '');
  v_visitor text := nullif(left(coalesce(p_visitor, ''), 64), '');
begin
  if p_event not in ('view', 'read', 'share') then
    return;
  end if;
  if p_event = 'share' and v_channel not in ('whatsapp', 'facebook', 'linkedin', 'x', 'email', 'copy', 'native') then
    return;
  end if;

  -- Only posts that are live on the website.
  select id into v_post_id
  from blog_posts
  where slug = p_slug and published = true and published_at <= now();
  if v_post_id is null then
    return;
  end if;

  -- One view and one read per browser per post per 30 minutes.
  if p_event in ('view', 'read') and v_visitor is not null and exists (
    select 1 from blog_post_events
    where post_id = v_post_id and visitor_id = v_visitor and event = p_event
      and created_at > now() - interval '30 minutes'
  ) then
    return;
  end if;

  insert into blog_post_events (post_id, event, channel, source, visitor_id)
  values (v_post_id, p_event, case when p_event = 'share' then v_channel end, v_source, v_visitor);
end;
$$;

revoke all on function public.record_blog_event(text, text, text, text, text) from public;
grant execute on function public.record_blog_event(text, text, text, text, text) to anon, authenticated;

-- Totals per post for the admin. security_invoker makes the view obey the
-- table's RLS, so only admins see numbers.
create or replace view public.blog_post_stats
with (security_invoker = true) as
select
  post_id,
  count(*) filter (where event = 'view')                                        as views,
  count(distinct visitor_id) filter (where event = 'view')                      as unique_readers,
  count(*) filter (where event = 'read')                                        as reads,
  count(*) filter (where event = 'share')                                       as shares,
  count(*) filter (where event = 'view' and created_at > now() - interval '7 days') as views_7d,
  max(created_at) filter (where event = 'view')                                 as last_viewed_at
from public.blog_post_events
group by post_id;
