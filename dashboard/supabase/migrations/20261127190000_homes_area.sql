-- One place for houses (Enzo, 27/11/2026): Settings › Houses, Settings › Website
-- homes and QA › Homes become a single "Homes" area. Opening it needs
-- homes.register. settings.houses (see every house) and settings.website (edit
-- the website page) stay as the finer permissions inside the Homes group, so no
-- row policy changes. The catalog area is 'settings' so the existing
-- has_workspace_section() logic treats it as always enabled.

insert into public.workspace_section_catalog (id, area, director_only)
values ('homes.register', 'settings', false)
on conflict (id) do nothing;

-- Everyone who could open any of the three old screens can open Homes.
update public.workspace_access access
set visible_sections = array(
  select distinct section from unnest(
    array_remove(access.visible_sections, 'qa.homes')
    || case when access.visible_sections && array['qa.homes','settings.houses','settings.website']::text[]
         then array['homes.register']::text[] else '{}'::text[] end
  ) as section
)
where access.visible_sections && array['qa.homes','settings.houses','settings.website']::text[];

-- QA › Homes no longer exists.
delete from public.workspace_section_catalog where id = 'qa.homes';
