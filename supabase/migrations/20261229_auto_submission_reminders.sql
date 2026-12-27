alter table public.organizations
  add column if not exists auto_reminders_enabled boolean not null default false,
  add column if not exists auto_reminders_day smallint not null default 1,
  add column if not exists auto_reminders_last_sent_at timestamptz;

alter table public.organizations
  drop constraint if exists organizations_auto_reminders_day_check;

alter table public.organizations
  add constraint organizations_auto_reminders_day_check
  check (auto_reminders_day between 1 and 28);
