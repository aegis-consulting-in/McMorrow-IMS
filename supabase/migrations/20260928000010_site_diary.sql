-- Daily site diary (time on site / project, no cost fields).

create type public.site_diary_status as enum ('draft', 'submitted');

create table public.site_diary_entries (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete restrict,
  work_date date not null,
  site_id uuid references public.sites (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  milestone_id uuid references public.project_milestones (id) on delete set null,
  work_type text not null default 'Labour',
  time_in time not null,
  time_out time not null,
  break_minutes integer not null default 60 check (break_minutes >= 0 and break_minutes < 1440),
  work_description text not null default '',
  status public.site_diary_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index site_diary_entries_date_idx on public.site_diary_entries (work_date desc);
create index site_diary_entries_employee_idx on public.site_diary_entries (employee_id);
create index site_diary_entries_project_idx on public.site_diary_entries (project_id);

create trigger site_diary_entries_set_updated_at before update on public.site_diary_entries
  for each row execute function public.set_updated_at();

alter table public.site_diary_entries enable row level security;

create policy "site_diary_entries: read" on public.site_diary_entries
  for select to authenticated
  using (
    deleted_at is null
    and (
      public.has_permission('site_diary.view')
      or created_by = auth.uid()
      or (project_id is not null and public.can_access_entity('project', project_id))
    )
  );

create policy "site_diary_entries: insert" on public.site_diary_entries
  for insert to authenticated
  with check (public.has_permission('site_diary.create'));

create policy "site_diary_entries: update" on public.site_diary_entries
  for update to authenticated
  using (
    deleted_at is null
    and (public.has_permission('site_diary.edit') or created_by = auth.uid())
  )
  with check (public.has_permission('site_diary.edit') or created_by = auth.uid());

insert into public.permissions (key, module, action, description) values
  ('site_diary.view',   'site_diary', 'view',   'View daily site diary entries'),
  ('site_diary.create', 'site_diary', 'create', 'Create site diary entries'),
  ('site_diary.edit',   'site_diary', 'edit',   'Edit site diary entries'),
  ('site_diary.delete', 'site_diary', 'delete', 'Delete site diary entries'),
  ('site_diary.export', 'site_diary', 'export', 'Export site diary to CSV')
on conflict (key) do update
  set module = excluded.module, action = excluded.action, description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.name = 'Admin' and p.key like 'site_diary.%'
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key = any (array[
  'site_diary.view', 'site_diary.create', 'site_diary.edit', 'site_diary.export', 'site_diary.delete'
])
where r.name in ('Construction Management', 'Manager')
on conflict do nothing;

grant select, insert, update, delete on public.site_diary_entries to authenticated, service_role;