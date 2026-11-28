-- New phone number and the company's social profiles.
-- The website already uses these as defaults; this stores them so they show
-- in Admin › Site settings and can be edited there. Values are JSON (jsonb).

insert into public.site_settings (key, value, description, updated_at) values
  ('office_phone',     '"0111 256 669"',                                             'Main phone number', now()),
  ('social_facebook',  '"https://web.facebook.com/profile.php?id=61592824675970"',   'Facebook page',     now()),
  ('social_instagram', '"https://www.instagram.com/cherithinformatics/"',            'Instagram profile', now()),
  ('social_tiktok',    '"https://www.tiktok.com/@cherith.informatics"',                'TikTok profile',    now()),
  ('social_linkedin',  '"https://www.linkedin.com/company/cherithgeomatics"',        'LinkedIn page',     now())
on conflict (key) do update set value = excluded.value, updated_at = now();

-- Older keys from initial1.sql, kept consistent in case anything still reads them.
update public.site_settings
set value = jsonb_set(value, '{phone}', '"0111 256 669"'), updated_at = now()
where key = 'contact_info';

update public.site_settings
set value = '{"facebook": "https://web.facebook.com/profile.php?id=61592824675970", "instagram": "https://www.instagram.com/cherithinformatics/", "tiktok": "https://www.tiktok.com/@cherith.informatics", "linkedin": "https://www.linkedin.com/company/cherithgeomatics"}'::jsonb,
    updated_at = now()
where key = 'social_links';
