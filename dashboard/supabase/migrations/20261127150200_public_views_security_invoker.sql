-- The public views now run with the caller's rights (Supabase lint 0010).
-- anon gets column-level SELECT on the public columns only, and RLS limits it
-- to published rows. qa_homes.address, controller_email and every staff column
-- stay out of reach: anon has no privilege on them.

alter view public.public_website_homes set (security_invoker = true);
alter view public.public_job_roles set (security_invoker = true);

-- Houses: only id, name, provision and active, and only houses with a published page.
grant select (id, name, provision, active) on public.qa_homes to anon;
drop policy if exists "Public website houses" on public.qa_homes;
create policy "Public website houses" on public.qa_homes for select to anon
  using (active and exists (
    select 1 from public.website_homes w where w.home_id = qa_homes.id and w.published
  ));

grant select (id, home_id, slug, published, sort_order, location, area, audience, overview,
  facts, offers, living, nearby, map_lat, map_lon, vacancies, vacancies_updated_on)
  on public.website_homes to anon;
drop policy if exists "Public website homes" on public.website_homes;
create policy "Public website homes" on public.website_homes for select to anon
  using (published);

grant select (website_home_id, storage_path, alt, illustrative, sort_order, created_at)
  on public.website_home_photos to anon;
drop policy if exists "Public website photos" on public.website_home_photos;
create policy "Public website photos" on public.website_home_photos for select to anon
  using (exists (
    select 1 from public.website_homes w where w.id = website_home_photos.website_home_id and w.published
  ));

grant select (id, title, summary, location_text, hours_text, salary_text, closing_on,
  job_description_path, job_description_name, application_form_path, application_form_name,
  published, sort_order)
  on public.hr_job_roles to anon;
drop policy if exists "Public job roles" on public.hr_job_roles;
create policy "Public job roles" on public.hr_job_roles for select to anon
  using (published and (closing_on is null or closing_on >= (now() at time zone 'Europe/London')::date));

notify pgrst, 'reload schema';
