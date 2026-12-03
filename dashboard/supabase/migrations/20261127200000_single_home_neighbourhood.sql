-- One neighbourhood per house (Enzo, 27/11/2026). qa_homes.neighbourhood still
-- held the old street-based names (Milne Park, Crimsworth, Friday Road, Victoria
-- Rd, Heathfields) while the website page had the real area. The house record is
-- now the only source: it takes the website area, and the public view reads the
-- neighbourhood from the house.

update public.qa_homes h
set neighbourhood = w.area
from public.website_homes w
where w.home_id = h.id and nullif(trim(w.area), '') is not null and h.neighbourhood is distinct from w.area;

create or replace view public.public_website_homes with (security_invoker = true) as
select
  w.slug,
  h.name,
  h.provision,
  w.location,
  coalesce(nullif(trim(h.neighbourhood), ''), w.area) as area,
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

-- The neighbourhood is public (never the address): anon may read it for published houses.
grant select (neighbourhood) on public.qa_homes to anon;

notify pgrst, 'reload schema';
