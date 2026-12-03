-- Online job applications from the public Careers page (Enzo, 27/11/2026).
-- The website uploads an optional CV to the private "job-applications" bucket
-- and calls public.submit_job_application(). That function validates the data,
-- adds the candidate to HR › Recruitment (stage Applied) and stores the full
-- application. Applicants can write but never read: only people who can see the
-- candidate in HR can read the application or download the CV.
-- No National Insurance number, full address or criminal record questions.

create table if not exists public.hr_job_applications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null unique references public.hr_recruitment_candidates(id) on delete cascade,
  role_id uuid references public.hr_job_roles(id) on delete set null,
  role_title text not null check (char_length(trim(role_title)) between 2 and 120),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' and char_length(email) <= 200),
  phone text not null check (char_length(trim(phone)) between 7 and 30),
  area text not null default '' check (char_length(area) <= 80),
  hours_preference text not null check (hours_preference in ('Full-time','Part-time','Bank or flexible','Not sure yet')),
  start_when text not null default '' check (char_length(start_when) <= 120),
  right_to_work text not null check (right_to_work in ('Yes','No')),
  dbs_update_service text not null check (dbs_update_service in ('Yes','No','Not sure')),
  driving_licence text not null check (driving_licence in ('Yes','No')),
  experience text not null check (char_length(trim(experience)) between 1 and 3000),
  qualifications text not null default '' check (char_length(qualifications) <= 500),
  motivation text not null check (char_length(trim(motivation)) between 1 and 2000),
  cv_path text unique,
  cv_name text check (cv_name is null or char_length(cv_name) <= 200),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists hr_job_applications_role_idx on public.hr_job_applications(role_id, created_at desc);

alter table public.hr_job_applications enable row level security;
revoke all on public.hr_job_applications from public, anon, authenticated;
grant select, delete on public.hr_job_applications to authenticated;
grant all on public.hr_job_applications to service_role;

-- Same visibility as the candidate in HR › Recruitment (the subquery runs under its RLS).
drop policy if exists "Job applications read" on public.hr_job_applications;
create policy "Job applications read" on public.hr_job_applications for select to authenticated
  using (exists (select 1 from public.hr_recruitment_candidates c where c.id = candidate_id));
drop policy if exists "Job applications delete" on public.hr_job_applications;
create policy "Job applications delete" on public.hr_job_applications for delete to authenticated
  using ((select private.is_director()));

drop trigger if exists audit_hr_job_applications on public.hr_job_applications;
create trigger audit_hr_job_applications after insert or update or delete on public.hr_job_applications
  for each row execute function private.log_activity();

-- Private bucket for CVs ------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-applications', 'job-applications', false, 10485760, array[
  'application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Job application CV upload" on storage.objects;
drop policy if exists "Job application CV read" on storage.objects;
drop policy if exists "Job application CV delete" on storage.objects;
-- Anyone may upload one new file under incoming/<uuid>/; nobody can list, read or overwrite it.
create policy "Job application CV upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'job-applications' and name ~ '^incoming/[0-9a-f-]{36}/[^/]{1,160}$');
create policy "Job application CV read" on storage.objects for select to authenticated
  using (bucket_id = 'job-applications' and exists (
    select 1 from public.hr_job_applications a where a.cv_path = storage.objects.name));
create policy "Job application CV delete" on storage.objects for delete to authenticated
  using (bucket_id = 'job-applications' and (select private.is_director()));

-- Submit ----------------------------------------------------------------------------------------
create or replace function public.submit_job_application(application jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  role_row public.hr_job_roles%rowtype;
  cv text := nullif(trim(application->>'cv_path'), '');
  candidate uuid;
  created uuid;
  today date := (now() at time zone 'Europe/London')::date;
begin
  if coalesce((application->>'consent')::boolean, false) is not true then
    raise exception 'Please agree to the privacy notice.' using errcode = '22023';
  end if;
  select * into role_row from public.hr_job_roles r
  where r.id = nullif(application->>'role_id', '')::uuid
    and r.published and (r.closing_on is null or r.closing_on >= today);
  if not found then
    raise exception 'This role is no longer open.' using errcode = 'P0002';
  end if;
  -- One application per email and role every 10 minutes (double clicks, resubmits).
  if exists (select 1 from public.hr_job_applications a
             where a.role_id = role_row.id and lower(a.email) = lower(trim(application->>'email'))
               and a.created_at > now() - interval '10 minutes') then
    raise exception 'We already have this application. Thank you.' using errcode = '23505';
  end if;
  if cv is not null then
    if cv !~ '^incoming/[0-9a-f-]{36}/[^/]{1,160}$'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'job-applications' and o.name = cv
                      and o.created_at > now() - interval '2 hours')
       or exists (select 1 from public.hr_job_applications a where a.cv_path = cv) then
      raise exception 'Please attach your CV again.' using errcode = '22023';
    end if;
  end if;

  insert into public.hr_recruitment_candidates (candidate_name, role_title, stage, applied_on, notes)
  values (left(trim(application->>'full_name'), 120), role_row.title, 'Applied', today, 'Online application from the website.')
  returning id into candidate;

  insert into public.hr_job_applications (
    candidate_id, role_id, role_title, full_name, email, phone, area, hours_preference, start_when,
    right_to_work, dbs_update_service, driving_licence, experience, qualifications, motivation, cv_path, cv_name)
  values (
    candidate, role_row.id, role_row.title, trim(application->>'full_name'), lower(trim(application->>'email')),
    trim(application->>'phone'), trim(coalesce(application->>'area', '')), application->>'hours_preference',
    trim(coalesce(application->>'start_when', '')), application->>'right_to_work', application->>'dbs_update_service',
    application->>'driving_licence', trim(application->>'experience'), trim(coalesce(application->>'qualifications', '')),
    trim(application->>'motivation'), cv, nullif(left(trim(coalesce(application->>'cv_name', '')), 200), ''))
  returning id into created;
  return created;
end;
$$;
revoke all on function public.submit_job_application(jsonb) from public;
grant execute on function public.submit_job_application(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
