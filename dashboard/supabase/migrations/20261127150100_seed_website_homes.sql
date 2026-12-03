-- Seed: website content per house, copied from the website's static data
-- (website/lib/homes.ts and home-details.ts) on 27/11/2026, so the dashboard
-- starts exactly where the website is. Photos point at files shipped with the
-- website ("/images/homes/..."). Safe to re-run: existing rows are left alone.

with target as (select id from public.qa_homes where name = 'Sapphire House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'sapphire', true, 10, 'Vauxhall, Lambeth', 'Vauxhall', 'Men aged 18+', 'A three-bedroom shared setting in Vauxhall for adults who may benefit from access to transport, community, education and employment opportunities.',
    '[{"icon":"home","title":"3 bedrooms","text":"Shared setting"},{"icon":"water","title":"2 bathrooms","text":"Shared"},{"icon":"user","title":"Men","text":"Aged 18+"},{"icon":"heart","title":"Supported living","text":"CQC registered service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"cutlery","label":"Shared kitchen"},{"icon":"water","label":"Two shared bathrooms"},{"icon":"sofa","label":"Shared living room"},{"icon":"signal","label":"Wi-Fi"},{"icon":"tree","label":"Outdoor space"},{"icon":"user","label":"Keyworker support"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"The home","text":"Three bedrooms in a shared supported living setting, with two shared bathrooms."},{"title":"Life in Vauxhall","text":"Excellent transport connections and access to community, education and employment opportunities."},{"title":"Support for independence","text":"Support is shaped around assessed needs and personal goals, with planned reviews as independence develops."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"Vauxhall station: Underground, rail and buses."},{"icon":"cart","title":"Shops","text":"Local shops and supermarkets nearby."},{"icon":"steth","title":"Health","text":"GP surgeries and pharmacies in the area."},{"icon":"bulb","title":"Education and work","text":"Colleges, training and job support within reach."}]'::jsonb, 51.487, -0.123
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/sapphire-living.webp","alt":"Living room at Sapphire House","illustrative":false,"ord":1},{"path":"/images/homes/sapphire-bedroom.webp","alt":"A bedroom at Sapphire House","illustrative":false,"ord":2},{"path":"/images/homes/sapphire-bathroom.webp","alt":"Bathroom with a bath at Sapphire House","illustrative":false,"ord":3},{"path":"/images/homes/sapphire-courtyard.webp","alt":"Courtyard at the back of Sapphire House","illustrative":false,"ord":4},{"path":"/images/homes/sapphire-kitchen.webp","alt":"Kitchen at Sapphire House","illustrative":false,"ord":5}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

with target as (select id from public.qa_homes where name = 'Garnet House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'garnet', true, 20, 'Coulsdon, Croydon', 'Coulsdon', 'Adults aged 18+, mixed', 'A three-bedroom shared setting for adults developing independence with support shaped around their assessed needs.',
    '[{"icon":"home","title":"3 bedrooms","text":"Shared setting"},{"icon":"tree","title":"Residential area","text":"South London"},{"icon":"user","title":"Adults","text":"Aged 18+"},{"icon":"heart","title":"Supported living","text":"CQC registered service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"cutlery","label":"Shared kitchen"},{"icon":"water","label":"Shared bathrooms"},{"icon":"sofa","label":"Shared living room"},{"icon":"signal","label":"Wi-Fi"},{"icon":"tree","label":"Outdoor space"},{"icon":"user","label":"Keyworker support"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"The home","text":"A three-bedroom shared supported living provision in a residential South London setting."},{"title":"A supported next step","text":"For adults developing independence while continuing to benefit from planned support."},{"title":"A plan built around the person","text":"Individual needs and goals shape the support, with progress reviewed together."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"Coulsdon Town and Coulsdon South stations, plus local buses."},{"icon":"cart","title":"Shops","text":"Local shops and supermarkets nearby."},{"icon":"steth","title":"Health","text":"GP surgeries and pharmacies in the area."},{"icon":"bulb","title":"Education and work","text":"Colleges, training and job support within reach."}]'::jsonb, 51.32, -0.139
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/card-garnet.webp","alt":"Open-plan kitchen and living area at Garnet House","illustrative":false,"ord":1},{"path":"/images/homes/garnet-bedroom.webp","alt":"A bedroom at Garnet House","illustrative":false,"ord":2},{"path":"/images/homes/garnet-bathroom.webp","alt":"Shower room at Garnet House","illustrative":false,"ord":3},{"path":"/images/homes/homes-hero-lounge.webp","alt":"Lounge at Garnet House","illustrative":false,"ord":4},{"path":"/images/homes/garnet-high-street.webp","alt":"Shops and a bus stop on Coulsdon high street","illustrative":false,"ord":5}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

with target as (select id from public.qa_homes where name = 'Ruby House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'ruby', true, 30, 'South Croydon', 'South Croydon', 'Women aged 18+', 'A female-only setting for women whose preferences and needs include personal space and a quieter residential environment.',
    '[{"icon":"user","title":"Female-only","text":"Women aged 18+"},{"icon":"water","title":"Allocated bathrooms","text":"Personal space"},{"icon":"tree","title":"Quieter setting","text":"Residential area"},{"icon":"heart","title":"Supported living","text":"CQC registered service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"water","label":"Allocated bathroom"},{"icon":"cutlery","label":"Fully equipped kitchen"},{"icon":"sofa","label":"Shared living room"},{"icon":"user","label":"Female-only home"},{"icon":"cutlery","label":"Dining space"},{"icon":"tree","label":"Outdoor garden"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"Personal space","text":"A female-only environment with allocated bathroom arrangements."},{"title":"A quieter setting","text":"A residential location in South Croydon for women who value privacy and a quieter environment."},{"title":"The right fit","text":"Preferences, personal space and support needs guide matching and the individual support plan."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"Tramlink and South Croydon station nearby."},{"icon":"cart","title":"Shops","text":"Shopping centres and Tesco nearby."},{"icon":"steth","title":"Health","text":"Croydon University Hospital and NHS GP surgeries."},{"icon":"bulb","title":"Education and work","text":"Croydon College and local training within reach."}]'::jsonb, 51.363, -0.093
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/card-ruby.webp","alt":"Living room with a bay window at Ruby House","illustrative":false,"ord":1},{"path":"/images/homes/ruby-bedroom.webp","alt":"A bedroom at Ruby House","illustrative":false,"ord":2},{"path":"/images/homes/ruby-garden.webp","alt":"Garden at Ruby House","illustrative":false,"ord":3},{"path":"/images/homes/ruby-kitchen.webp","alt":"Kitchen at Ruby House","illustrative":false,"ord":4}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

with target as (select id from public.qa_homes where name = 'Emerald House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'emerald', true, 40, 'New Addington, Croydon', 'New Addington', 'Adults aged 18+, mixed', 'Supported living focused on preparation for adulthood and the practical skills needed for greater independence.',
    '[{"icon":"home","title":"Shared setting","text":"Own bedroom"},{"icon":"piggy","title":"Life skills","text":"Budgeting and money"},{"icon":"user","title":"Adults","text":"Aged 18+"},{"icon":"heart","title":"Supported living","text":"CQC registered service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"cutlery","label":"Shared kitchen"},{"icon":"sofa","label":"Shared living room"},{"icon":"signal","label":"Wi-Fi"},{"icon":"tree","label":"Outdoor space"},{"icon":"user","label":"Keyworker support"},{"icon":"piggy","label":"Budgeting support"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"Everyday independence","text":"Practical life skills, managing money and building relationships are central to the support."},{"title":"Community and opportunity","text":"Support with community participation, education, employment and training goals."},{"title":"Preparing for the next step","text":"Goals are agreed with the person and reviewed as their confidence and independence develop."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"New Addington tram stop and local buses."},{"icon":"cart","title":"Shops","text":"Local shops and supermarkets nearby."},{"icon":"steth","title":"Health","text":"GP surgeries and pharmacies in the area."},{"icon":"bulb","title":"Education and work","text":"Colleges, training and job support within reach."}]'::jsonb, 51.343, -0.016
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/emerald-lounge.webp","alt":"Lounge at Emerald House","illustrative":false,"ord":1},{"path":"/images/homes/emerald-bedroom.webp","alt":"A bedroom at Emerald House","illustrative":false,"ord":2},{"path":"/images/homes/emerald-kitchen.webp","alt":"Kitchen at Emerald House","illustrative":false,"ord":3},{"path":"/images/homes/emerald-garden.webp","alt":"Garden at Emerald House","illustrative":false,"ord":4}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

with target as (select id from public.qa_homes where name = 'Onyx House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'onyx', true, 50, 'Mitcham, Merton', 'Mitcham', 'Women aged 18+', 'A female-only home in Mitcham for women who want their own space, a calm shared home and good links to Tooting and Croydon.',
    '[{"icon":"user","title":"Female-only","text":"Women aged 18+"},{"icon":"water","title":"Own bedroom","text":"Personal space"},{"icon":"tree","title":"Good transport links","text":"Residential area"},{"icon":"heart","title":"Supported living","text":"CQC registered service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"water","label":"Bathroom with bath"},{"icon":"cutlery","label":"Fully equipped kitchen"},{"icon":"sofa","label":"Shared living room"},{"icon":"user","label":"Female-only home"},{"icon":"cutlery","label":"Dining space"},{"icon":"tree","label":"Outdoor garden"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"Personal space","text":"A female-only home with private bedrooms and a shared living room, kitchen and dining space."},{"title":"Connected to the area","text":"A residential street in Mitcham, with buses to Tooting, Croydon and Sutton and Morden Hall Park nearby."},{"title":"The right fit","text":"Preferences, personal space and support needs guide matching and the individual support plan."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"Local buses to Tooting, Croydon and Sutton; Tooting station about 10–15 minutes’ walk."},{"icon":"cart","title":"Shops","text":"Tesco, Sainsbury’s, Lidl and Aldi, plus Morden Hall Park nearby."},{"icon":"steth","title":"Health","text":"Local GP surgeries and pharmacies within walking distance."},{"icon":"bulb","title":"Education and work","text":"Jobcentre Plus Mitcham, Merton’s employment service and local libraries."}]'::jsonb, 51.414, -0.157
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/onyx-living.webp","alt":"Living room at Onyx House","illustrative":false,"ord":1},{"path":"/images/homes/onyx-bedroom.webp","alt":"A bedroom at Onyx House","illustrative":false,"ord":2},{"path":"/images/homes/onyx-bathroom.webp","alt":"Bathroom with a bath at Onyx House","illustrative":false,"ord":3},{"path":"/images/homes/onyx-kitchen.webp","alt":"Kitchen and dining table at Onyx House","illustrative":false,"ord":4}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

with target as (select id from public.qa_homes where name = 'Hematite House'),
inserted as (
  insert into public.website_homes (home_id, slug, published, sort_order, location, area, audience, overview, facts, offers, living, nearby, map_lat, map_lon)
  select id, 'hematite', true, 60, 'Mitcham, Merton', 'Mitcham', 'Young people aged 16–17', 'Supported accommodation for young people aged 16 to 17, with staff on hand to help them build the everyday skills they need for adult life.',
    '[{"icon":"user","title":"Young people","text":"Aged 16–17"},{"icon":"key","title":"Own bedroom","text":"Personal space"},{"icon":"user","title":"Key worker","text":"Regular one-to-one time"},{"icon":"heart","title":"Ofsted","text":"Regulated service"}]'::jsonb, '[{"icon":"key","label":"Your own bedroom"},{"icon":"water","label":"Shared bathroom"},{"icon":"cutlery","label":"Fully equipped kitchen"},{"icon":"sofa","label":"Shared living room"},{"icon":"user","label":"Staff support on hand"},{"icon":"cutlery","label":"Dining space"},{"icon":"bulb","label":"Help with education and work"},{"icon":"shield","label":"Support planned around you"}]'::jsonb, '[{"title":"Personal space","text":"Private bedrooms with a shared kitchen and living space, so young people can practise running a home with support close by."},{"title":"Connected to the area","text":"A residential area of Mitcham, in the London Borough of Merton."},{"title":"The right fit","text":"Preferences, personal space and support needs guide matching and the individual support plan."}]'::jsonb, '[{"icon":"bus","title":"Transport","text":"[Transport links to confirm.]"},{"icon":"cart","title":"Shops","text":"[Local shops to confirm.]"},{"icon":"steth","title":"Health","text":"[GP and pharmacy details to confirm.]"},{"icon":"bulb","title":"Education and work","text":"[Colleges, training and work support to confirm.]"}]'::jsonb, 51.403, -0.167
  from target
  on conflict (home_id) do nothing
  returning id
)
insert into public.website_home_photos (website_home_id, storage_path, alt, illustrative, sort_order)
select inserted.id, photo.path, photo.alt, photo.illustrative, photo.ord * 10
from inserted, jsonb_to_recordset('[{"path":"/images/homes/hematite-living.webp","alt":"A bright living room with a desk","illustrative":true,"ord":1},{"path":"/images/homes/hematite-bedroom.webp","alt":"A simple single bedroom","illustrative":true,"ord":2},{"path":"/images/homes/hematite-bathroom.webp","alt":"A shower room","illustrative":true,"ord":3},{"path":"/images/homes/hematite-kitchen.webp","alt":"A small kitchen with open shelves","illustrative":true,"ord":4},{"path":"/images/homes/hematite-lounge.webp","alt":"A lounge with a sofa by the window","illustrative":true,"ord":5}]'::jsonb)
  as photo(path text, alt text, illustrative boolean, ord int)
on conflict (storage_path) do nothing;

-- Careers roles named in the 27/11 meeting, as unpublished drafts until Joel
-- sends the job descriptions and the application form.
insert into public.hr_job_roles (title, location_text, sort_order)
select role.title, 'Across our South London homes', role.ord
from (values ('Support Worker', 10), ('Senior Support Worker', 20), ('Therapist', 30)) as role(title, ord)
where not exists (select 1 from public.hr_job_roles existing where existing.title = role.title);
