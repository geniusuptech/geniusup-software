-- Billing: per-organization pricing + invoice records (SUPER_ADMIN only)

alter table organizations
  add column if not exists monthly_fee_cents integer not null default 0,
  add column if not exists per_student_fee_cents integer not null default 0;

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  invoice_number text not null unique,
  period_label text not null,
  amount_cents integer not null,
  currency text not null default 'ZAR',
  status text not null default 'PAID' check (status in ('DRAFT', 'SENT', 'PAID', 'OVERDUE')),
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists invoices_organization_id_idx on invoices(organization_id);
create index if not exists invoices_issued_at_idx on invoices(issued_at desc);

alter table invoices enable row level security;

drop policy if exists "invoices_super_admin_all" on invoices;
create policy "invoices_super_admin_all" on invoices for all to authenticated
  using (public.current_role() = 'SUPER_ADMIN')
  with check (public.current_role() = 'SUPER_ADMIN');
