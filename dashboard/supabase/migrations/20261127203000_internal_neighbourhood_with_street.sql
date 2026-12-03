-- Internal neighbourhood = street + area, so staff can tell the houses apart
-- (Enzo, 27/11/2026). Only the house number and the full address stay off the
-- website. The website keeps its own area text (website_homes.location/area),
-- so this replaces 20261127200000's link between the two.

update public.qa_homes set neighbourhood = 'Coulsdon Road, Coulsdon' where code = 'CH2';
update public.qa_homes set neighbourhood = 'Heathfield Road, South Croydon' where code = 'CH3';
update public.qa_homes set neighbourhood = 'Crimsworth Road, Vauxhall' where code = 'CH4';
update public.qa_homes set neighbourhood = 'Friday Road, Mitcham' where code = 'CH5';
update public.qa_homes set neighbourhood = 'Victoria Road, Mitcham' where code = 'CH6';
update public.qa_homes set neighbourhood = 'Milne Park, New Addington' where code = 'CH7';

-- The public view reads the website's own area again.
create or replace view public.public_website_homes with (security_invoker = true) as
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

revoke select (neighbourhood) on public.qa_homes from anon;

notify pgrst, 'reload schema';
