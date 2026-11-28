-- Blog post: "How to verify land boundaries in Kenya before you buy"
-- Scheduled to go live Thursday 17 December 2026, 08:00 East Africa Time.
--
-- How scheduling works: the row is stored as published with a future
-- published_at. The public site only lists posts whose published_at has
-- passed, and the blog list, home page and sitemap refresh every few minutes,
-- so it appears on its own at that time. In the admin it shows as "Scheduled".
--
-- Run once in Supabase › SQL Editor. Safe to re-run: if a post with this slug
-- already exists, nothing changes.
--
-- After running: open the post in Admin › Blog and
--   1. upload the cover image (land-boundary-beacon-verification-kenya.jpg),
--   2. use "Insert image" to add the map-extract image at the end of Step 4.

insert into public.blog_posts (
  title,
  slug,
  excerpt,
  content,
  author,
  category,
  reading_time,
  cover_image_url,
  featured,
  published,
  published_at,
  scheduled_for,
  seo_title,
  meta_description,
  tags,
  created_at,
  updated_at
)
values (
  'How to verify land boundaries in Kenya before you buy',
  'verify-land-boundaries-kenya',
  'A title deed proves who owns the land. It doesn''t always prove where the boundary runs. Five steps to check a plot before you pay, from surveyors who have worked in all 47 counties since 2006.',
  $body$The call usually comes after the money has gone.

"We bought a plot. Now the neighbour says our fence is on his land."

"The title says half an acre. We've paced it out three times. It's nowhere near."

"The broker showed us the plot. Turns out he showed us the wrong one."

We've been surveying land in Kenya since 2006, across all 47 counties, and we've heard every version of these stories. Almost every time, a few days of checking *before* the sale would have caught the problem.

So here's how to check, in plain language, before you pay a shilling.

## A title deed proves ownership. It doesn't always prove the boundary.

This surprises a lot of buyers, so let's start here.

Land in Kenya sits under one of two boundary systems.

**Fixed boundaries** are common in towns. The land has been surveyed by a licensed surveyor, the survey has been approved by the Director of Surveys, and the approved plan is treated as the true, accurate boundary. Every corner has coordinates on record.

**General boundaries** are common in rural areas. Here the government guarantees the title, meaning who owns the parcel. It does not guarantee exactly where the line runs. The map that goes with the title, the Registry Index Map, shows roughly where your parcel sits, and the real boundary is the hedge, fence or beacons on the ground. The law also puts the job of keeping those features in good order on the owner.

What this means for you: a clean title can still come with a boundary that's moved, been encroached on, or was never where you were told. Paper alone won't tell you. The ground will.

## Step 1: Run an official search

Start with the paperwork. An official search tells you who owns the parcel, its size, and whether there are any charges, cautions or restrictions on it.

- **In Nairobi and Murang'a**, and in registry sections already moved online in Mombasa, Kiambu, Machakos and Isiolo, the search is done on Ardhisasa.
- **Everywhere else**, it's done at the land registry counter.
- **Ardhisasa has had outages this year**, so check the platform is working, and that your parcel's registry is on it, before you plan around it.

Search the exact parcel number on the title, in your own name or your advocate's. Don't accept a search certificate the seller hands you.

**Our tip:** note the area on the search. That's the size on paper. We'll compare it with the size on the ground later.

## Step 2: Get the map that goes with the title

Every parcel has a map behind it. Which one depends on the boundary system:

- **Fixed boundaries:** a survey plan or deed plan, with the coordinates of every beacon on record at Survey of Kenya.
- **General boundaries:** the Registry Index Map (RIM) sheet that shows your parcel and its neighbours.

If the plot came from a recent subdivision, ask one more question: has the subdivision been completed and registered, with new parcel numbers and an updated map? A plot carved out "on paper" but not yet registered is a red flag. You may be buying something that doesn't legally exist yet.

You don't need to read these maps yourself. Your surveyor will. But get copies, and keep them with your sale documents.

## Step 3: Hire a licensed surveyor, and check the licence

This is the step most buyers skip. It's also the one that catches the expensive problems.

Only licensed surveyors are legally allowed to determine land boundaries in Kenya. In May 2026 the Land Surveyors' Board warned the public about unqualified people offering survey services, and asked everyone to check a surveyor's registration and annual practising status on the Board's online register at [lsb.go.ke](https://lsb.go.ke) before hiring them.

So ask any surveyor, us included, for their licence details, and check them. A legitimate firm will be glad you asked.

## Step 4: What actually happens on the ground

Here's what a boundary verification looks like when we do it as part of our [land and cadastral surveys](/services/land-cadastral-surveys):

1. **We pull the records:** the survey plan or RIM, beacon coordinates, and the plans of neighbouring parcels.
2. **We find the beacons.** Some are easy to spot. Some are buried, broken or have been quietly moved.
3. **We measure them** with RTK GPS and a total station, accurate to centimetres, and compare every position with the records.
4. **We work out the real area** and compare it with the area on the title.
5. **We check for encroachment:** fences, walls, buildings or crops crossing the line, in either direction.
6. **We check the access road** exists on the ground where the map says it does.
7. **We hand you a clear report**, with a map showing the boundary on record against what's actually there, plus photos of every beacon.

How long does it take? When the records are available, usually days, not weeks.

## Step 5: Read the report before you sign anything

The report will land in one of three places:

- **It matches.** Go ahead with confidence.
- **Small differences.** These are normal, especially with general boundaries. Ask your surveyor to explain them, and let your advocate decide whether they matter.
- **Big problems:** missing beacons, a shortfall in area, encroachment, or the wrong plot altogether. **Stop.** Ask the seller to have the beacons re-established before completion, renegotiate the price, or walk away.

Better still, ask your advocate to make completion of the sale conditional on a satisfactory survey report. Then the check isn't a favour from the seller. It's part of the deal.

## Red flags that should make you slow down

- The seller resists an official search or a surveyor's visit.
- There are no beacons, and "the boundary is that tree over there."
- A broker shows you the plot, and you never meet the owner on site.
- The size you're shown doesn't match the size on the title.
- The plot comes from a subdivision that hasn't been registered yet.
- The access road is "coming soon."
- The price is far below everything around it.

One red flag doesn't mean walk away. It means check harder.

## Buying from abroad?

If you're a Kenyan living outside the country, you don't have to fly home to do this properly. We can verify the plot on your behalf, then send you photos of every beacon, the measured coordinates and a map of your boundary laid over drone or satellite imagery. You'll see exactly what you're buying, wherever you are.

## The bottom line

A boundary check costs a small fraction of the price of the land. A boundary dispute can cost years, legal fees and peace of mind.

Check first. Then buy with confidence.

---

**Buying land? Let's check it before you pay.** Send us the parcel number and location, and we'll tell you what's needed.

Call **0111 256 669**, email **info@cherith.co.ke**, or [request a survey](/contact).

*Cherith GeoSystems has carried out land, engineering and GIS surveys across all 47 counties of Kenya since 2006. This guide is general information, not legal advice. Your advocate handles the legal side of any land purchase.*$body$,
  'Cherith GeoSystems',
  'Land Buyer''s Guide',
  '7 min read',
  null, -- upload the cover image in the admin after running this
  true,
  true,
  '2026-12-17 08:00:00+03',
  '2026-12-17 08:00:00+03',
  'How to Verify Land Boundaries in Kenya Before You Buy | Cherith GeoSystems',
  'Before you pay for land in Kenya, check that the boundary on paper matches the ground. A 5-step guide from surveyors who have done it in all 47 counties since 2006.',
  '["land buying", "boundary verification", "cadastral survey", "title deed", "Ardhisasa", "Kenya"]'::jsonb,
  now(),
  now()
)
on conflict (slug) do nothing;
