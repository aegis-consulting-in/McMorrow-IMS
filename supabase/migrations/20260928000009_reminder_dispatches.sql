-- Tracks sent due-date reminders so a daily cron does not resend the same lead-day notice.

create table public.reminder_dispatches (
  kind text not null check (kind in ('training', 'equipment', 'supplier')),
  entity_id uuid not null,
  due_date date not null,
  lead_days int not null check (lead_days >= 0),
  sent_at timestamptz not null default now(),
  primary key (kind, entity_id, due_date, lead_days)
);

create index reminder_dispatches_sent_at_idx on public.reminder_dispatches (sent_at desc);

alter table public.reminder_dispatches enable row level security;

comment on table public.reminder_dispatches is
  'Server-only deduplication for scheduled reminder emails (service role bypasses RLS).';