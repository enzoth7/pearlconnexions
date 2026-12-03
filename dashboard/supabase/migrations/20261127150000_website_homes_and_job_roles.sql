-- Website content managed from the dashboard (Joel, 27/11/2026):
--   * Settings › Website homes: what the public website shows for each house
--     (texts, photos, area, map, placement vacancies).
--   * HR › Vacancies: job roles for the Careers page, with job description and
--     application form files.
-- The public website reads two published views with the anon key. This is the
-- first anon grant in the project: the views expose only published rows and
-- public columns (never qa_homes.address, controller_email or staff data).

-- 0. Hematite House is the confirmed name of CH6 Victoria Rd ---------------------
update public.qa_homes set name = 'Hematite House'
where code = 'CH6' and name = 'Victoria Rd';

-- 1. Permission keys -------------------------------------------------------------
insert into public.workspace_section_catalog (id, area, director_only) values
  ('settings.website', 'settings', false),
  ('hr.vacancies', 'hr', false)
on conflict (id) do nothing;

-- 2. Website content per house ------------------------------------------------------
create table if not exists public.website_homes (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null unique references public.qa_homes(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  published boolean not null default false,
  sort_order integer not null default 100,
  -- Neighbourhood and borough only, never a street (GDPR, 27/11/2026).
  location text not null default '' check (char_length(location) <= 120),
  area text not null default '' check (char_length(area) <= 80),
  audience text not null default '' check (char_length(audience) <= 120),
  overview text not null default '' check (char_length(overview) <= 600),
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  offers jsonb not null default '[]'::jsonb check (jsonb_typeof(offers) = 'array'),
  living jsonb not null default '[]'::jsonb check (jsonb_typeof(living) = 'array'),
  nearby jsonb not null default '[]'::jsonb check (jsonb_typeof(nearby) = 'array'),
  map_lat numeric(8,5) check (map_lat is null or map_lat between 49 and 61),
  map_lon numeric(8,5) check (map_lon is null or map_lon between -9 and 3),
  vacancies integer check (vacancies is null or vacancies between 0 and 50),
  vacancies_updated_on date,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null default auth.uid()
);

create table if not exists public.website_home_photos (
  id uuid primary key default gen_random_uuid(),
  website_home_id uuid not null references public.website_homes(id) on delete cascade,
  -- Either an object in the public "website-media" bucket ("<website home id>/<file>")
  -- or a file already shipped with the website ("/images/homes/<file>").
  storage_path text not null unique,
  alt text not null check (char_length(trim(alt)) between 3 and 200),
  illustrative boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  uploaded_by uuid references auth.users(id) on delete set null default auth.uid()
);
create index if not exists website_home_photos_home_idx on public.website_home_photos(website_home_id, sort_order);

-- 3. Job roles for Careers -----------------------------------------------------------
create table if not exists public.hr_job_roles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  location_text text not null default '' check (char_length(location_text) <= 120),
  hours_text text not null default '' check (char_length(hours_text) <= 120),
  salary_text text not null default '' check (char_length(salary_text) <= 120),
  closing_on date,
  job_description_path text,
  job_description_name text,
  application_form_path text,
  application_form_name text,
  published boolean not null default false,
  sort_order integer not null default 100,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null default auth.uid()
);

-- Optimistic locking (same rule as the HR registers).
drop trigger if exists guard_website_home on public.website_homes;
create trigger guard_website_home before insert or update on public.website_homes
  for each row execute function private.guard_hr_register();
drop trigger if exists guard_hr_job_role on public.hr_job_roles;
create trigger guard_hr_job_role before insert or update on public.hr_job_roles
  for each row execute function private.guard_hr_register();

-- 4. Row level security -----------------------------------------------------------------
alter table public.website_homes enable row level security;
alter table public.website_home_photos enable row level security;
alter table public.hr_job_roles enable row level security;
revoke all on public.website_homes, public.website_home_photos, public.hr_job_roles from anon;
grant select, insert, update, delete on public.website_homes, public.website_home_photos, public.hr_job_roles to authenticated;
grant all on public.website_homes, public.website_home_photos, public.hr_job_roles to service_role;

drop policy if exists "Website homes manage" on public.website_homes;
create policy "Website homes manage" on public.website_homes for all to authenticated
  using ((select private.has_workspace_section('settings.website')))
  with check ((select private.has_workspace_section('settings.website')));
drop policy if exists "Website photos manage" on public.website_home_photos;
create policy "Website photos manage" on public.website_home_photos for all to authenticated
  using ((select private.has_workspace_section('settings.website')))
  with check ((select private.has_workspace_section('settings.website')));
drop policy if exists "Job roles manage" on public.hr_job_roles;
create policy "Job roles manage" on public.hr_job_roles for all to authenticated
  using ((select private.has_workspace_section('hr.vacancies')))
  with check ((select private.has_workspace_section('hr.vacancies')));
-- The Website homes tab lists every house, so it can read qa_homes.
drop policy if exists "Settings Website read homes" on public.qa_homes;
create policy "Settings Website read homes" on public.qa_homes for select to authenticated
  using ((select private.has_workspace_section('settings.website')));

-- 5. Public storage for website photos and Careers files -------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('website-media', 'website-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('website-files', 'website-files', true, 10485760, array[
  'application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Website media write" on storage.objects;
drop policy if exists "Website media delete" on storage.objects;
drop policy if exists "Website files write" on storage.objects;
drop policy if exists "Website files delete" on storage.objects;
create policy "Website media write" on storage.objects for insert to authenticated
  with check (bucket_id = 'website-media' and (select private.has_workspace_section('settings.website')));
create policy "Website media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'website-media' and (select private.has_workspace_section('settings.website')));
create policy "Website files write" on storage.objects for insert to authenticated
  with check (bucket_id = 'website-files' and (select private.has_workspace_section('hr.vacancies')));
create policy "Website files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'website-files' and (select private.has_workspace_section('hr.vacancies')));

-- 6. Audit -------------------------------------------------------------------------------------
drop trigger if exists audit_website_homes on public.website_homes;
create trigger audit_website_homes after insert or update or delete on public.website_homes
  for each row execute function private.log_activity();
drop trigger if exists audit_website_home_photos on public.website_home_photos;
create trigger audit_website_home_photos after insert or update or delete on public.website_home_photos
  for each row execute function private.log_activity();
drop trigger if exists audit_hr_job_roles on public.hr_job_roles;
create trigger audit_hr_job_roles after insert or update or delete on public.hr_job_roles
  for each row execute function private.log_activity();

-- 7. Published views read by the public website ----------------------------------------------
-- Views run with the owner's rights (no security_invoker), so anon reads only
-- what the view selects. Only published rows of active houses appear.
create or replace view public.public_website_homes as
select
  w.slug,
  h.name,
  h.provision,
  w.location,
  w.area,
  w.audience,
  w.overview,
  w.facts,
  w.offers,
  w.living,
  w.nearby,
  w.map_lat,
  w.map_lon,
  w.vacancies,
  w.vacancies_updated_on,
  w.sort_order,
  coalesce((
    select jsonb_agg(jsonb_build_object('path', p.storage_path, 'alt', p.alt, 'illustrative', p.illustrative)
      order by p.sort_order, p.created_at)
    from public.website_home_photos p where p.website_home_id = w.id
  ), '[]'::jsonb) as photos
from public.website_homes w
join public.qa_homes h on h.id = w.home_id
where w.published and h.active;

create or replace view public.public_job_roles as
select id, title, summary, location_text, hours_text, salary_text, closing_on,
  job_description_path, job_description_name, application_form_path, application_form_name, sort_order
from public.hr_job_roles
where published and (closing_on is null or closing_on >= (now() at time zone 'Europe/London')::date);

-- Supabase grants every privilege on new relations to anon and authenticated by
-- default, and public_job_roles is a simple (auto-updatable) view: revoke all
-- first so the views are strictly read-only, then allow select.
revoke all on public.public_website_homes, public.public_job_roles from public, anon, authenticated;
grant select on public.public_website_homes, public.public_job_roles to anon, authenticated;

notify pgrst, 'reload schema';
