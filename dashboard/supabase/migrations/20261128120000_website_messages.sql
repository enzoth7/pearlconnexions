-- Website contact enquiries and feedback / complaints are kept in the dashboard
-- (Enzo, 28/11/2026). Until Pearl has a sending domain nothing is emailed, so the
-- database is where a message arrives. The public can only submit: it can never
-- read, change or list messages. Enquiries and feedback have separate permissions
-- because complaints can hold sensitive details (27/11 routing: placements to
-- operations, feedback and complaints to HR).

insert into public.workspace_section_catalog (id, area, director_only) values
  ('messages.enquiries', 'settings', false),
  ('messages.feedback', 'settings', false)
on conflict (id) do nothing;

create table if not exists public.website_messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('enquiry', 'feedback')),
  name text not null default '' check (char_length(name) <= 100),
  email text not null default '' check (char_length(email) <= 254),
  phone text not null default '' check (char_length(phone) <= 40),
  -- Feedback has one optional "email or telephone" field.
  contact text not null default '' check (char_length(contact) <= 254),
  service text not null default '' check (char_length(service) <= 60),
  area text not null default '' check (char_length(area) <= 100),
  message text not null check (char_length(trim(message)) between 1 and 5000),
  status text not null default 'New' check (status in ('New', 'In progress', 'Closed')),
  internal_notes text not null default '' check (char_length(internal_notes) <= 4000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  check (kind <> 'enquiry' or (char_length(trim(name)) > 0 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'))
);
create index if not exists website_messages_kind_idx on public.website_messages(kind, created_at desc);

-- Optimistic locking, same rule as the HR registers, and who changed it.
create or replace function private.guard_website_message() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.version <> old.version + 1 then
    raise exception 'This message changed. Reload before saving.' using errcode = '40001';
  end if;
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end $$;
drop trigger if exists guard_website_message on public.website_messages;
create trigger guard_website_message before update on public.website_messages
  for each row execute function private.guard_website_message();

-- Audit without copying personal content: who did what, and the status only.
create or replace function private.log_private_record() returns trigger
language plpgsql security definer set search_path = '' as $$
declare before_row jsonb; after_row jsonb;
begin
  before_row := case when tg_op in ('UPDATE', 'DELETE') then jsonb_strip_nulls(jsonb_build_object(
    'id', to_jsonb(old)->'id', 'kind', to_jsonb(old)->'kind', 'status', to_jsonb(old)->'status', 'version', to_jsonb(old)->'version')) end;
  after_row := case when tg_op in ('INSERT', 'UPDATE') then jsonb_strip_nulls(jsonb_build_object(
    'id', to_jsonb(new)->'id', 'kind', to_jsonb(new)->'kind', 'status', to_jsonb(new)->'status', 'version', to_jsonb(new)->'version')) end;
  insert into public.activity_log(actor_id, table_name, record_id, operation, old_data, new_data)
  values (auth.uid(), tg_table_name, case when tg_op = 'DELETE' then old.id else new.id end, tg_op, before_row, after_row);
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function private.log_private_record() from public, anon, authenticated;

drop trigger if exists audit_website_messages on public.website_messages;
create trigger audit_website_messages after insert or update or delete on public.website_messages
  for each row execute function private.log_private_record();
-- Online job applications: same privacy rule (they were copied in full).
drop trigger if exists audit_hr_job_applications on public.hr_job_applications;
create trigger audit_hr_job_applications after insert or update or delete on public.hr_job_applications
  for each row execute function private.log_private_record();

alter table public.website_messages enable row level security;
revoke all on public.website_messages from public, anon, authenticated;
grant select, delete on public.website_messages to authenticated;
grant update (status, internal_notes, version) on public.website_messages to authenticated;
grant all on public.website_messages to service_role;

drop policy if exists "Website messages read" on public.website_messages;
create policy "Website messages read" on public.website_messages for select to authenticated
  using (case kind when 'enquiry' then (select private.has_workspace_section('messages.enquiries'))
                   else (select private.has_workspace_section('messages.feedback')) end);
drop policy if exists "Website messages update" on public.website_messages;
create policy "Website messages update" on public.website_messages for update to authenticated
  using (case kind when 'enquiry' then (select private.has_workspace_section('messages.enquiries'))
                   else (select private.has_workspace_section('messages.feedback')) end)
  with check (case kind when 'enquiry' then (select private.has_workspace_section('messages.enquiries'))
                        else (select private.has_workspace_section('messages.feedback')) end);
drop policy if exists "Website messages delete" on public.website_messages;
create policy "Website messages delete" on public.website_messages for delete to authenticated
  using ((select private.is_director()));

create or replace function public.submit_website_message(message jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m_kind text := message->>'kind';
  m_text text := trim(coalesce(message->>'message', ''));
  m_email text := lower(trim(coalesce(message->>'email', '')));
  m_contact text := trim(coalesce(message->>'contact', ''));
begin
  if m_kind is null or m_kind not in ('enquiry', 'feedback') or m_text = '' then
    raise exception 'Please check the form.' using errcode = '22023';
  end if;
  -- A double click or a retry must not create the message twice.
  if exists (select 1 from public.website_messages w
             where w.kind = m_kind and w.message = m_text and w.email = m_email and w.contact = m_contact
               and w.created_at > now() - interval '10 minutes') then
    return;
  end if;
  -- Flood guard: the form falls back to the email address and telephone number.
  if (select count(*) from public.website_messages w where w.created_at > now() - interval '10 minutes') >= 100 then
    raise exception 'Too many messages right now.' using errcode = '53400';
  end if;
  insert into public.website_messages (kind, name, email, phone, contact, service, area, message)
  values (m_kind, trim(coalesce(message->>'name', '')), m_email, trim(coalesce(message->>'phone', '')), m_contact,
          trim(coalesce(message->>'service', '')), trim(coalesce(message->>'area', '')), m_text);
end;
$$;
revoke all on function public.submit_website_message(jsonb) from public;
grant execute on function public.submit_website_message(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
