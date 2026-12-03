-- New permission "Add support managers" (27/11 meeting): a manager can name any
-- colleague with Workbook access as support on an action they lead, without the
-- right to change who owns it. Off by default; the director grants it per person.

alter table public.managers add column if not exists can_assign_support boolean not null default false;

create or replace function private.ancestors_allow_manager_permission(target_user uuid, requested_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  with recursive chain as (
    select parent.id,parent.parent_manager_id,array[parent.id] path
    from public.profiles target
    join public.managers employee on employee.id=target.manager_id
    join public.managers parent on parent.id=employee.parent_manager_id
    where target.id=target_user and target.role='manager'
    union all
    select parent.id,parent.parent_manager_id,chain.path||parent.id
    from chain join public.managers parent on parent.id=chain.parent_manager_id
    where not parent.id=any(chain.path)
  )
  select not exists(
    select 1 from chain
    left join public.profiles p on p.manager_id=chain.id and p.role in ('manager','director')
    left join public.managers m on m.id=chain.id
    where p.role is distinct from 'director' and not coalesce(
      case requested_permission
        when 'add_actions' then m.can_add_actions
        when 'edit_actions' then m.can_edit_actions
        when 'delete_actions' then m.can_delete_actions
        when 'reassign_actions' then m.can_reassign_actions
        when 'assign_support' then m.can_assign_support
        when 'sign_off_actions' then m.can_sign_off_actions
        when 'manage_employees' then m.can_manage_employees
        when 'manage_logins' then m.can_manage_logins
        else false end, false)
  );
$$;

create or replace function private.current_manager_has_permission(requested_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.profiles p join public.managers m on m.id=p.manager_id
    where p.id=auth.uid() and p.role='manager'
      and case requested_permission
        when 'add_actions' then m.can_add_actions
        when 'edit_actions' then m.can_edit_actions
        when 'delete_actions' then m.can_delete_actions
        when 'reassign_actions' then m.can_reassign_actions
        when 'assign_support' then m.can_assign_support
        when 'sign_off_actions' then m.can_sign_off_actions
        when 'manage_employees' then m.can_manage_employees
        when 'manage_logins' then m.can_manage_logins
        else false end
      and private.ancestors_allow_manager_permission(p.id,requested_permission)
  );
$$;

-- Only a director can grant it, like the other action permissions.
create or replace function private.prevent_manager_permission_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and (select private.is_manager())
     and (
       new.can_add_actions is distinct from old.can_add_actions
       or new.can_edit_actions is distinct from old.can_edit_actions
       or new.can_delete_actions is distinct from old.can_delete_actions
       or new.can_reassign_actions is distinct from old.can_reassign_actions
       or new.can_assign_support is distinct from old.can_assign_support
       or new.can_sign_off_actions is distinct from old.can_sign_off_actions
       or new.can_manage_employees is distinct from old.can_manage_employees
       or new.can_manage_logins is distinct from old.can_manage_logins
     ) then
    raise exception 'Only a director can change manager permissions' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists managers_protect_permissions on public.managers;
create trigger managers_protect_permissions
  before update of can_add_actions, can_edit_actions, can_delete_actions, can_reassign_actions, can_assign_support,
    can_sign_off_actions, can_manage_employees, can_manage_logins
  on public.managers for each row execute function private.prevent_manager_permission_changes();

-- A manager who adds an employee cannot create them with the permission already on.
drop policy if exists "Team manager insert employee" on public.managers;
create policy "Team manager insert employee" on public.managers for insert to authenticated
  with check ((select private.current_manager_can_manage_employees())
    and parent_manager_id = (select private.current_manager_id())
    and not can_manage_employees and can_add_actions and can_edit_actions and not can_delete_actions
    and can_reassign_actions and not can_assign_support and can_sign_off_actions and not can_manage_logins);

-- Colleagues who can be named as support: active logins that can open the Workbook.
create or replace function private.is_support_option(target_manager uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.managers m
    join public.profiles p on p.manager_id = m.id and p.role in ('manager', 'director')
    left join public.workspace_access a on a.user_id = p.id
    where m.id = target_manager and m.include_in_org_chart
      and (p.role = 'director' or coalesce(a.workbook, false))
  );
$$;

create or replace function public.support_manager_options()
returns table(id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.name from public.managers m
  where private.has_workbook_access()
    and (private.is_director() or private.current_manager_has_permission('assign_support'))
    and private.is_support_option(m.id)
  order by m.name;
$$;
revoke all on function public.support_manager_options() from public, anon;
grant execute on function public.support_manager_options() to authenticated;

create or replace function private.can_assign_action_support(action_uuid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select private.current_manager_has_permission('assign_support'))
    and (select private.manager_action_in_edit_scope(action_uuid));
$$;
revoke all on function private.is_support_option(uuid), private.can_assign_action_support(uuid) from public, anon;
grant execute on function private.is_support_option(uuid), private.can_assign_action_support(uuid) to authenticated;

-- Support rows only: owners still need the reassign permission.
drop policy if exists "Manager adds support" on public.action_participants;
create policy "Manager adds support" on public.action_participants for insert to authenticated
  with check (responsibility_type = 'Support'
    and (select private.can_assign_action_support(action_id))
    and (select private.is_support_option(manager_id)));
drop policy if exists "Manager removes support" on public.action_participants;
create policy "Manager removes support" on public.action_participants for delete to authenticated
  using (responsibility_type = 'Support' and (select private.can_assign_action_support(action_id)));

notify pgrst, 'reload schema';
