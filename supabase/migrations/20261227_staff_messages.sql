-- Org-isolated staff notes between ORG_ADMIN and COORDINATOR profiles.
create table if not exists public.staff_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz
);

create index if not exists idx_staff_messages_org_pair
  on public.staff_messages(organization_id, sender_id, recipient_id, created_at desc);
create index if not exists idx_staff_messages_recipient_unread
  on public.staff_messages(recipient_id, read_at) where read_at is null;

alter table public.staff_messages enable row level security;

drop policy if exists "staff_messages_select" on public.staff_messages;
create policy "staff_messages_select" on public.staff_messages for select using (
  organization_id = public.current_org_id()
  and public.current_role() in ('ORG_ADMIN', 'COORDINATOR')
  and (sender_id = auth.uid() or recipient_id = auth.uid())
);

drop policy if exists "staff_messages_insert" on public.staff_messages;
create policy "staff_messages_insert" on public.staff_messages for insert with check (
  organization_id = public.current_org_id()
  and sender_id = auth.uid()
  and public.current_role() in ('ORG_ADMIN', 'COORDINATOR')
  and exists (
    select 1 from public.profiles recipient
    where recipient.id = staff_messages.recipient_id
      and recipient.organization_id = public.current_org_id()
      and recipient.status = 'ACTIVE'
      and recipient.role in ('ORG_ADMIN', 'COORDINATOR')
      and recipient.role <> public.current_role()
  )
);

drop policy if exists "staff_messages_sender_update" on public.staff_messages;
create policy "staff_messages_sender_update" on public.staff_messages for update using (
  sender_id = auth.uid()
  and organization_id = public.current_org_id()
) with check (
  sender_id = auth.uid()
  and organization_id = public.current_org_id()
);

-- Coordinators need to see the org admin profile to start a chat.
drop policy if exists "profiles_coordinator_org_admin" on public.profiles;
create policy "profiles_coordinator_org_admin" on public.profiles for select using (
  public.current_role() = 'COORDINATOR'
  and role = 'ORG_ADMIN'
  and organization_id = public.current_org_id()
);

create or replace function public.mark_staff_messages_read(p_ids uuid[])
returns void language sql security definer set search_path = public as $$
  update public.staff_messages
  set read_at = now()
  where id = any(p_ids)
    and recipient_id = auth.uid()
    and organization_id = public.current_org_id()
    and read_at is null;
$$;

grant execute on function public.mark_staff_messages_read(uuid[]) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.staff_messages;
exception when duplicate_object then null; end $$;
