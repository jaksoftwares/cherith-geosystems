-- Scheduled posts are stored as published with a future published_at.
-- The website already hides them until that time, but the old policy let
-- anyone with the public (anon) key read their text early through the API.
-- Only posts whose time has come are public now; admins still see everything
-- through "Admin manage blog".

drop policy if exists "Public read blog" on public.blog_posts;
create policy "Public read blog" on public.blog_posts
  for select
  using (published = true and published_at is not null and published_at <= now());
