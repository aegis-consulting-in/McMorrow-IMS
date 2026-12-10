-- Free-text name for the person on site when worker_kind is contractor.

alter table public.site_diary_entries
  add column if not exists contractor_person_name text;