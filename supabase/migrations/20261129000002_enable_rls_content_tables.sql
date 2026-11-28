-- Make Row Level Security explicit on every table the app uses.
-- initial1.sql created policies for these tables but only enabled RLS on four
-- of them; a policy has no effect while RLS is off, so the anon key could
-- read and write everything. Enabling RLS twice is harmless.

alter table public.services          enable row level security;
alter table public.service_categories enable row level security;
alter table public.projects          enable row level security;
alter table public.blog_posts        enable row level security;
alter table public.site_settings     enable row level security;
alter table public.contacts          enable row level security;
alter table public.survey_requests   enable row level security;
alter table public.quote_requests    enable row level security;
alter table public.consultations     enable row level security;
alter table public.partners          enable row level security;
alter table public.testimonials      enable row level security;
alter table public.leadership        enable row level security;
alter table public.regional_experience enable row level security;
alter table public.assets_inventory  enable row level security;

-- Partners and testimonials had no policies at all.
drop policy if exists "Public read partners" on public.partners;
create policy "Public read partners" on public.partners for select using (true);
drop policy if exists "Admin manage partners" on public.partners;
create policy "Admin manage partners" on public.partners for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read testimonials" on public.testimonials;
create policy "Public read testimonials" on public.testimonials for select using (true);
drop policy if exists "Admin manage testimonials" on public.testimonials;
create policy "Admin manage testimonials" on public.testimonials for all using (public.is_admin()) with check (public.is_admin());

-- The equipment and software inventory is internal: admins only.
drop policy if exists "Public read assets" on public.assets_inventory;
