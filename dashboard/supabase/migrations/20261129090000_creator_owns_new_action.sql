-- Someone with "Add actions" but not "Reassign actions" can own the action they just
-- created, as the form says ("assigned to you automatically"). It only covers an action
-- that has no owner yet, so it never changes who owns an existing one.
create or replace function private.can_own_new_action(action_uuid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.current_manager_has_permission('add_actions')
    and exists (select 1 from public.actions a where a.id = action_uuid and a.created_by = auth.uid())
    and not exists (select 1 from public.action_participants p where p.action_id = action_uuid and p.responsibility_type <> 'Support');
$$;
revoke all on function private.can_own_new_action(uuid) from public, anon;
grant execute on function private.can_own_new_action(uuid) to authenticated;

drop policy if exists "Creator owns new action" on public.action_participants;
create policy "Creator owns new action" on public.action_participants for insert to authenticated
  with check (responsibility_type = 'Owner'
    and manager_id = (select private.current_manager_id())
    and private.can_own_new_action(action_id));
