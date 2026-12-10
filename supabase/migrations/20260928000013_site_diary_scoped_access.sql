-- Scoped site diary access: own logs, manager team, full view for admin / construction management.

insert into public.permissions (key, module, action, description) values
  ('site_diary.team', 'site_diary', 'team', 'View and manage site diary for yourself and your reports')
on conflict (key) do update
  set module = excluded.module, action = excluded.action, description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = 'site_diary.team'
where r.name = 'Admin'
on conflict do nothing;

-- Employees: log and export their own time only (RLS).
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = any (array[
  'site_diary.create', 'site_diary.edit', 'site_diary.export'
])
where r.name = 'Employee'
on conflict do nothing;

-- Managers: team scope (not organisation-wide view).
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = 'site_diary.team'
where r.name = 'Manager'
on conflict do nothing;

delete from public.role_permissions rp
using public.roles r, public.permissions p
where rp.role_id = r.id
  and rp.permission_id = p.id
  and r.name = 'Manager'
  and p.key = 'site_diary.view';

drop policy if exists "site_diary_entries: read" on public.site_diary_entries;
drop policy if exists "site_diary_entries: insert" on public.site_diary_entries;
drop policy if exists "site_diary_entries: update" on public.site_diary_entries;

create policy "site_diary_entries: read" on public.site_diary_entries
  for select to authenticated
  using (
    deleted_at is null
    and (
      public.has_permission('site_diary.view')
      or (
        worker_kind = 'employee'
        and employee_id is not null
        and employee_id = public.current_employee_id()
      )
      or (
        public.has_permission('site_diary.team')
        and worker_kind = 'employee'
        and employee_id is not null
        and (
          employee_id = public.current_employee_id()
          or public.is_manager_of(employee_id)
        )
      )
      or (
        public.has_permission('site_diary.team')
        and worker_kind = 'contractor'
        and created_by = auth.uid()
      )
    )
  );

create policy "site_diary_entries: insert" on public.site_diary_entries
  for insert to authenticated
  with check (
    public.has_permission('site_diary.view')
    or (
      public.has_permission('site_diary.team')
      and (
        worker_kind = 'contractor'
        or (
          worker_kind = 'employee'
          and employee_id is not null
          and (
            employee_id = public.current_employee_id()
            or public.is_manager_of(employee_id)
          )
        )
      )
    )
    or (
      public.has_permission('site_diary.create')
      and not public.has_permission('site_diary.view')
      and not public.has_permission('site_diary.team')
      and worker_kind = 'employee'
      and employee_id = public.current_employee_id()
    )
  );

create policy "site_diary_entries: update" on public.site_diary_entries
  for update to authenticated
  using (
    deleted_at is null
    and (
      (public.has_permission('site_diary.edit') and public.has_permission('site_diary.view'))
      or (
        public.has_permission('site_diary.edit')
        and worker_kind = 'employee'
        and employee_id = public.current_employee_id()
      )
      or (
        public.has_permission('site_diary.edit')
        and public.has_permission('site_diary.team')
        and (
          (
            worker_kind = 'employee'
            and employee_id is not null
            and (
              employee_id = public.current_employee_id()
              or public.is_manager_of(employee_id)
            )
          )
          or (worker_kind = 'contractor' and created_by = auth.uid())
        )
      )
    )
  )
  with check (
    public.has_permission('site_diary.view')
    or (
      public.has_permission('site_diary.team')
      and (
        worker_kind = 'contractor'
        or (
          worker_kind = 'employee'
          and employee_id is not null
          and (
            employee_id = public.current_employee_id()
            or public.is_manager_of(employee_id)
          )
        )
      )
    )
    or (
      public.has_permission('site_diary.create')
      and not public.has_permission('site_diary.view')
      and not public.has_permission('site_diary.team')
      and worker_kind = 'employee'
      and employee_id = public.current_employee_id()
    )
  );