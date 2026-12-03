-- Maintenance (27/11 meeting): before and after photos as evidence for inspection,
-- escalation of stalled issues, and a log of the emails sent to admin.

-- Who can see a maintenance issue.
create or replace function private.can_use_maintenance_record(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.qa_records r
    where r.id = target and r.kind = 'maintenance'
      and (private.is_director() or (
        private.has_maintenance_home(r.home_id)
        and (private.has_workspace_section('maintenance.issues')
          or private.has_workspace_section('maintenance.overview')
          or private.has_workspace_section('maintenance.historical'))))
  );
$$;
revoke all on function private.can_use_maintenance_record(uuid) from public, anon;
grant execute on function private.can_use_maintenance_record(uuid) to authenticated;

-- Photos -------------------------------------------------------------------
alter table public.record_attachments drop constraint if exists record_attachments_entity_check;
alter table public.record_attachments add constraint record_attachments_entity_check
  check (entity in ('expense', 'incident', 'invoice', 'payroll', 'maintenance_before', 'maintenance_after'));

create or replace function private.can_access_attachment(kind text, target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case kind
    when 'expense' then private.can_use_finance()
      and (private.has_workspace_section('finance.overview') or private.has_workspace_section('finance.expenses'))
      and exists (select 1 from public.finance_expenses e where e.id = target)
    when 'invoice' then private.can_use_finance()
      and (private.has_workspace_section('finance.overview') or private.has_workspace_section('finance.invoices'))
      and exists (select 1 from public.finance_invoices i where i.id = target)
    when 'payroll' then private.can_use_finance()
      and (private.has_workspace_section('finance.overview') or private.has_workspace_section('finance.payroll'))
      and exists (select 1 from public.finance_payroll_periods p where p.id = target)
    when 'incident' then (select private.is_director()) or exists (
      select 1 from public.qa_records r where r.id = target and (select private.has_qa_home_access(r.home_id))
    )
    when 'maintenance_before' then private.can_use_maintenance_record(target)
    when 'maintenance_after' then private.can_use_maintenance_record(target)
    else false
  end
$$;

create or replace function private.can_access_attachment_path(object_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when object_name ~ '^(expense|incident|invoice|payroll|maintenance_before|maintenance_after)/[0-9a-f-]{36}/'
      then private.can_access_attachment(split_part(object_name, '/', 1), split_part(object_name, '/', 2)::uuid)
    else false
  end
$$;

-- Evidence: only people who work on issues add photos, and only the person who
-- added one, or whoever manages maintenance, can remove it.
drop policy if exists "Maintenance photos insert" on public.record_attachments;
create policy "Maintenance photos insert" on public.record_attachments as restrictive for insert to authenticated
  with check (entity not like 'maintenance\_%' or (
    uploaded_by = (select auth.uid()) and content_type in ('image/jpeg', 'image/png', 'image/webp')
    and (select private.has_workspace_section('maintenance.issues'))));
drop policy if exists "Maintenance photos delete" on public.record_attachments;
create policy "Maintenance photos delete" on public.record_attachments as restrictive for delete to authenticated
  using (entity not like 'maintenance\_%' or uploaded_by = (select auth.uid()) or (select private.manages_maintenance()));
drop policy if exists "Maintenance photo files insert" on storage.objects;
create policy "Maintenance photo files insert" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'attachments' or name not like 'maintenance\_%' or (select private.has_workspace_section('maintenance.issues')));
drop policy if exists "Maintenance photo files delete" on storage.objects;
create policy "Maintenance photo files delete" on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'attachments' or name not like 'maintenance\_%'
    or owner_id = (select auth.uid()::text) or (select private.manages_maintenance()));

-- Escalation ----------------------------------------------------------------
create table if not exists public.maintenance_escalations (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.qa_records(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 5 and 2000),
  escalated_by uuid references auth.users(id) on delete set null,
  escalated_by_name text not null default '',
  escalated_at timestamptz not null default now(),
  resolution text not null default '' check (char_length(resolution) <= 2000),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_by_name text not null default '',
  resolved_at timestamptz
);
-- One open escalation per issue.
create unique index if not exists maintenance_escalations_open_idx on public.maintenance_escalations(record_id) where resolved_at is null;
create index if not exists maintenance_escalations_record_idx on public.maintenance_escalations(record_id, escalated_at desc);

create or replace function private.guard_maintenance_escalation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor text := coalesce((select p.display_name from public.profiles p where p.id = auth.uid()), '');
begin
  if tg_op = 'INSERT' then
    new.escalated_by = auth.uid(); new.escalated_by_name = actor; new.escalated_at = now();
    new.resolution = ''; new.resolved_by = null; new.resolved_by_name = ''; new.resolved_at = null;
  else
    -- Deleting a login only clears who escalated or resolved it.
    if new.resolution is not distinct from old.resolution then return new; end if;
    if old.resolved_at is not null then raise exception 'This escalation is already resolved.'; end if;
    if char_length(trim(new.resolution)) < 5 then raise exception 'Describe how the escalation was resolved.'; end if;
    new.resolved_by = auth.uid(); new.resolved_by_name = actor; new.resolved_at = now();
  end if;
  return new;
end $$;
revoke all on function private.guard_maintenance_escalation() from public, anon, authenticated;
drop trigger if exists guard_maintenance_escalation on public.maintenance_escalations;
create trigger guard_maintenance_escalation before insert or update on public.maintenance_escalations
  for each row execute function private.guard_maintenance_escalation();
drop trigger if exists audit_maintenance_escalations on public.maintenance_escalations;
create trigger audit_maintenance_escalations after insert or update or delete on public.maintenance_escalations
  for each row execute function private.log_activity();

create or replace function private.can_escalate_maintenance(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_workspace_section('maintenance.issues') and private.can_use_maintenance_record(target)
    and exists (select 1 from public.qa_records r where r.id = target and not r.is_draft and r.status <> 'Completed');
$$;
revoke all on function private.can_escalate_maintenance(uuid) from public, anon;
grant execute on function private.can_escalate_maintenance(uuid) to authenticated;

alter table public.maintenance_escalations enable row level security;
revoke all on public.maintenance_escalations from public, anon, authenticated;
grant select on public.maintenance_escalations to authenticated;
grant insert (record_id, reason) on public.maintenance_escalations to authenticated;
grant update (resolution) on public.maintenance_escalations to authenticated;
grant all on public.maintenance_escalations to service_role;
drop policy if exists "Escalations read" on public.maintenance_escalations;
create policy "Escalations read" on public.maintenance_escalations for select to authenticated
  using (private.can_use_maintenance_record(record_id));
drop policy if exists "Escalations insert" on public.maintenance_escalations;
create policy "Escalations insert" on public.maintenance_escalations for insert to authenticated
  with check (private.can_escalate_maintenance(record_id));
drop policy if exists "Escalations resolve" on public.maintenance_escalations;
create policy "Escalations resolve" on public.maintenance_escalations for update to authenticated
  using ((select private.manages_maintenance()) and private.can_use_maintenance_record(record_id))
  with check ((select private.manages_maintenance()) and private.can_use_maintenance_record(record_id));

-- Completing the issue closes its escalation.
create or replace function private.close_maintenance_escalation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.maintenance_escalations set resolution = 'Issue completed.' where record_id = new.id and resolved_at is null;
  return null;
end $$;
revoke all on function private.close_maintenance_escalation() from public, anon, authenticated;
drop trigger if exists close_maintenance_escalation on public.qa_records;
create trigger close_maintenance_escalation after update of status on public.qa_records
  for each row when (new.kind = 'maintenance' and new.status = 'Completed' and not new.is_draft and old.status is distinct from new.status)
  execute function private.close_maintenance_escalation();

-- Emails to admin: one per issue and one per escalation. Written by the server only.
create table if not exists public.maintenance_notices (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.qa_records(id) on delete cascade,
  escalation_id uuid references public.maintenance_escalations(id) on delete cascade,
  sent_to text not null,
  sent_at timestamptz not null default now()
);
create unique index if not exists maintenance_notices_once_idx on public.maintenance_notices(record_id, coalesce(escalation_id, '00000000-0000-0000-0000-000000000000'::uuid));
alter table public.maintenance_notices enable row level security;
revoke all on public.maintenance_notices from public, anon, authenticated;
grant all on public.maintenance_notices to service_role;

notify pgrst, 'reload schema';
