-- Tables for the content edited in Admin › Team & partners, Testimonials,
-- Regional reach and Assets. initial1.sql defines them, but they are missing
-- from the live database (the build reports "Could not find the table").
--
-- Each table is seeded with exactly what the website shows today, and only
-- when the table is empty, so running this again changes nothing. Seeding
-- matters: the public pages use their built-in content only while a table is
-- empty, so the first item added in the admin would otherwise replace the
-- whole list on the site.

create extension if not exists "uuid-ossp";

create table if not exists public.partners (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  subtitle text,
  logo_url text,
  position int default 0,
  created_at timestamptz default now()
);

create table if not exists public.testimonials (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  role text,
  content text not null,
  avatar_url text,
  rating int default 5,
  position int default 0,
  created_at timestamptz default now()
);

create table if not exists public.regional_experience (
  id uuid primary key default uuid_generate_v4(),
  country text not null,
  projects_count text,
  details text,
  expertise text[],
  position int default 0,
  created_at timestamptz default now()
);

create table if not exists public.leadership (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  role text,
  qualifications text[],
  memberships text,
  image_url text,
  position int default 0,
  created_at timestamptz default now()
);

create table if not exists public.assets_inventory (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  type text check (type in ('equipment', 'software')),
  description text,
  created_at timestamptz default now()
);

-- Seeds (current website content) ------------------------------------------

insert into public.partners (name, subtitle, position)
select * from (values
  ('United Nations', 'Partner', 0),
  ('UNHCR', 'Regional GIS Support', 1),
  ('IGAD', 'Cross-border Surveys', 2),
  ('Kenya Airports Authority', 'Infrastructure Mapping', 3),
  ('Maasai Mara', 'Conservation Mapping', 4),
  ('Equity Bank', 'Financial Verification', 5),
  ('KCB Bank', 'Land Appraisal Data', 6),
  ('Nairobi City County', 'Urban Planning Support', 7),
  ('Isiolo County', 'Cadastral Development', 8)
) as v(name, subtitle, position)
where not exists (select 1 from public.partners);

insert into public.testimonials (name, role, content, avatar_url, rating, position)
select * from (values
  ('Eng. Samuel Kojo', 'Senior Project Manager, BuildRight Construction',
   'Cherith GeoSystems provided exceptional accuracy in our latest infrastructure project. Their topographic surveys and underground mapping were critical for our foundation planning.',
   '/images/testimonial_1.png', 5, 0),
  ('Sarah Mwangi', 'Lead Architect, Urban Design Studio',
   'The level of detail in their GIS analysis and 3D terrain models has transformed our site planning phase. They are truly professional and always deliver on time.',
   '/images/testimonial_2.png', 5, 1),
  ('James Odhiambo', 'CEO, Eastlands Real Estate Developers',
   'Working with Cherith for our large-scale land subdivision was seamless. Their cadastral survey expertise and handling of government documentation save us months of delays.',
   '/images/testimonial_3.png', 5, 2),
  ('Dr. Linda Amenya', 'Environmental Consultant, GreenEarth Africa',
   'Their remote sensing and drone mapping capabilities are top-tier. We''ve used their insights for several environmental impact assessments with great success.',
   '/images/testimonial_4.png', 5, 3)
) as v(name, role, content, avatar_url, rating, position)
where not exists (select 1 from public.testimonials);

insert into public.leadership (name, role, qualifications, memberships, image_url, position)
select * from (values
  ('Okusimba George Omusotsi', 'Director',
   array['BSc (Surveying)', 'MSc (GIS)', 'PhD (Environmental Planning)'], 'Full Member, ISK',
   'https://ui-avatars.com/api/?name=Okusimba+George+Omusotsi&background=263678&color=fff&size=512', 0),
  ('Ilavonga Amos Shibutse', 'Lead Consultant',
   array['BSc (Surveying)', 'MSc (GIS)'], 'Associate Member, ISK',
   'https://ui-avatars.com/api/?name=Ilavonga+Amos+Shibutse&background=E31B23&color=fff&size=512', 1)
) as v(name, role, qualifications, memberships, image_url, position)
where not exists (select 1 from public.leadership);

insert into public.regional_experience (country, projects_count, details, expertise, position)
select * from (values
  ('Kenya', '400+', 'Nationwide coverage including major infrastructure like JKIA Airport and UN complexes.',
   array['Cadastral Surveying', 'Engineering Surveys', 'GPR', 'Web GIS'], 0),
  ('Rwanda', 'GIS Support', 'Regional spatial data integration and urban planning advisory services.',
   array['GIS Data Integration', 'Remote Sensing'], 1),
  ('Uganda', 'Cross-border Mapping', 'Supporting infrastructure development and topographic mapping for regional projects.',
   array['Topographic Surveys', 'GIS Modeling'], 2),
  ('Ethiopia', 'Regional Operations', 'Geospatial support for international agencies and regional infrastructure planning.',
   array['GIS Support', 'Asset Mapping'], 3),
  ('Eritrea', 'Specialized Surveys', 'Technical geospatial services for specialized regional development initiatives.',
   array['Environmental Monitoring', 'GIS'], 4),
  ('Burundi', 'Territorial Data Support', 'Contributing to regional GIS hubs and multi-lateral donor-funded projects.',
   array['Spatial Analysis', 'Mapping'], 5),
  ('South Africa', 'Technical Consultancy', 'High-level geospatial advisory and data verification for specialized industries.',
   array['Consultancy', 'Data Verification'], 6)
) as v(country, projects_count, details, expertise, position)
where not exists (select 1 from public.regional_experience);

insert into public.assets_inventory (name, type, description)
select * from (values
  ('RTK GPS', 'equipment', 'High-precision Real-Time Kinematic Global Positioning System for centimeter-level accuracy.'),
  ('Total Stations', 'equipment', 'Electronic/optical instruments used for surveying and building construction.'),
  ('Ground Penetrating Radar (GPR)', 'equipment', 'High-tech detection for subsurface utility mapping.'),
  ('ArcGIS', 'software', 'Professional geographic information system for working with maps and geographic information.'),
  ('QGIS', 'software', 'Open-source desktop geographic information system application.'),
  ('AutoCAD Civil 3D', 'software', 'Civil engineering design and documentation software.'),
  ('ERDAS Imagine', 'software', 'Remote sensing application with raster graphics processing capabilities.')
) as v(name, type, description)
where not exists (select 1 from public.assets_inventory);

-- Policies for leadership and regional_experience (partners, testimonials and
-- assets are handled in 20261129000002_enable_rls_content_tables.sql).
drop policy if exists "Public read leadership" on public.leadership;
create policy "Public read leadership" on public.leadership for select using (true);
drop policy if exists "Admin manage leadership" on public.leadership;
create policy "Admin manage leadership" on public.leadership for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read regional" on public.regional_experience;
create policy "Public read regional" on public.regional_experience for select using (true);
drop policy if exists "Admin manage regional" on public.regional_experience;
create policy "Admin manage regional" on public.regional_experience for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage assets" on public.assets_inventory;
create policy "Admin manage assets" on public.assets_inventory for all using (public.is_admin()) with check (public.is_admin());
