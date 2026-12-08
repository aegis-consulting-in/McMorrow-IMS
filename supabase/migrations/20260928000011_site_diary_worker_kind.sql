-- Site diary: employee vs contractor (supplier).

create type public.site_diary_worker_kind as enum ('employee', 'contractor');

alter table public.site_diary_entries
  add column if not exists worker_kind public.site_diary_worker_kind not null default 'employee',
  add column if not exists supplier_id uuid references public.suppliers (id) on delete restrict;

alter table public.site_diary_entries
  alter column employee_id drop not null;

alter table public.site_diary_entries
  drop constraint if exists site_diary_entries_worker_check;

alter table public.site_diary_entries
  add constraint site_diary_entries_worker_check check (
    (
      worker_kind = 'employee'
      and employee_id is not null
      and supplier_id is null
    )
    or (
      worker_kind = 'contractor'
      and supplier_id is not null
      and employee_id is null
    )
  );

create index if not exists site_diary_entries_supplier_idx on public.site_diary_entries (supplier_id);