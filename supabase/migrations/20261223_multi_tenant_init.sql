-- ============================================================================
-- GeniusUp multi-tenant initialization
-- Tenant isolation on every table via RLS + JWT/profile role helpers.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.user_role as enum ('SUPER_ADMIN', 'ORG_ADMIN', 'COORDINATOR');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.membership_status as enum ('ACTIVE', 'INVITED', 'DISABLED');
exception when duplicate_object then null; end $$;

-- 1. Organizations (multi-tenant root)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Profiles (1:1 with auth.users for unified login)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  role public.user_role not null,
  first_name text not null,
  last_name text not null,
  email text unique not null,
  must_change_password boolean not null default true,
  status public.membership_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  constraint org_required_for_non_super check (
    role = 'SUPER_ADMIN' or organization_id is not null
  )
);

-- 3. Students (passwordless v1 via submission_token)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  coordinator_id uuid references public.profiles(id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text not null,
  cohort text,
  submission_token uuid not null default gen_random_uuid() unique,
  token_expires_at timestamptz,
  last_reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, email)
);

-- 4. Student Submissions (marks & wellness updates)
create table if not exists public.student_submissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  submitted_by_token boolean not null default true,
  marks_json jsonb not null default '{}'::jsonb,
  notes text,
  submitted_at timestamptz not null default now()
);

-- 5. Onboarding Audit / Import Batches (Org CSV + Student CSV)
create table if not exists public.csv_import_batches (
  id uuid primary key default gen_random_uuid(),
  import_type text not null check (import_type in ('ORGANIZATIONS', 'STUDENTS')),
  organization_id uuid references public.organizations(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  total_rows int not null default 0,
  matched_rows int not null default 0,
  failed_rows int not null default 0,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_profiles_org_role on public.profiles(organization_id, role);
create index if not exists idx_students_org_coord on public.students(organization_id, coordinator_id);
create index if not exists idx_submissions_student on public.student_submissions(student_id, submitted_at desc);
create index if not exists idx_submissions_org on public.student_submissions(organization_id, submitted_at desc);

-- Enable RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.student_submissions enable row level security;
alter table public.csv_import_batches enable row level security;

-- Helper functions
create or replace function public.current_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid();
$$;

-- Public org-branding lookup used on the login screen before authentication.
create or replace function public.get_org_branding(p_slug text)
returns table (id uuid, name text, slug text, logo_url text)
language sql stable security definer set search_path = public as $$
  select o.id, o.name, o.slug, o.logo_url
  from public.organizations o
  where o.slug = lower(trim(p_slug)) and o.is_active = true
  limit 1;
$$;

-- Self-service profile updates (limited to safe columns / password completion).
create or replace function public.complete_password_change()
returns void language sql security definer set search_path = public as $$
  update public.profiles set must_change_password = false where id = auth.uid();
$$;

create or replace function public.update_my_profile(p_first_name text, p_last_name text)
returns public.profiles language sql security definer set search_path = public as $$
  update public.profiles
  set first_name = coalesce(nullif(trim(p_first_name), ''), first_name),
      last_name = coalesce(nullif(trim(p_last_name), ''), last_name)
  where id = auth.uid()
  returning *;
$$;

grant execute on function public.get_org_branding(text) to anon, authenticated;
grant execute on function public.complete_password_change() to authenticated;
grant execute on function public.update_my_profile(text, text) to authenticated;

-- RLS Policies: Organizations
drop policy if exists "orgs_select" on public.organizations;
create policy "orgs_select" on public.organizations for select using (
  public.current_role() = 'SUPER_ADMIN' or id = public.current_org_id()
);

drop policy if exists "orgs_super_admin_write" on public.organizations;
create policy "orgs_super_admin_write" on public.organizations for all using (
  public.current_role() = 'SUPER_ADMIN'
) with check (public.current_role() = 'SUPER_ADMIN');

-- RLS Policies: Profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select using (
  id = auth.uid()
  or public.current_role() = 'SUPER_ADMIN'
  or (public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id())
);

drop policy if exists "profiles_org_admin_manage" on public.profiles;
create policy "profiles_org_admin_manage" on public.profiles for all using (
  public.current_role() = 'SUPER_ADMIN'
  or (public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id() and role = 'COORDINATOR')
) with check (
  public.current_role() = 'SUPER_ADMIN'
  or (public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id() and role = 'COORDINATOR')
);

-- RLS Policies: Students (strict coordinator isolation)
drop policy if exists "students_select" on public.students;
create policy "students_select" on public.students for select using (
  public.current_role() = 'SUPER_ADMIN'
  or (public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id())
  or (public.current_role() = 'COORDINATOR' and coordinator_id = auth.uid())
);

drop policy if exists "students_org_admin_write" on public.students;
create policy "students_org_admin_write" on public.students for all using (
  public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id()
) with check (
  public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id()
);

-- RLS Policies: Submissions
drop policy if exists "submissions_select" on public.student_submissions;
create policy "submissions_select" on public.student_submissions for select using (
  exists (
    select 1 from public.students s
    where s.id = student_submissions.student_id
      and (
        public.current_role() = 'SUPER_ADMIN'
        or (public.current_role() = 'ORG_ADMIN' and s.organization_id = public.current_org_id())
        or (public.current_role() = 'COORDINATOR' and s.coordinator_id = auth.uid())
      )
  )
);
-- Inserts are performed exclusively by the submit-student-marks Edge Function
-- after validating the student's submission_token (service role bypasses RLS).

-- RLS Policies: Import Batches
drop policy if exists "batches_select" on public.csv_import_batches;
create policy "batches_select" on public.csv_import_batches for select using (
  public.current_role() = 'SUPER_ADMIN'
  or (organization_id = public.current_org_id() and public.current_role() = 'ORG_ADMIN')
);

drop policy if exists "batches_insert" on public.csv_import_batches;
create policy "batches_insert" on public.csv_import_batches for insert with check (
  public.current_role() = 'SUPER_ADMIN'
  or (public.current_role() = 'ORG_ADMIN' and organization_id = public.current_org_id())
);

-- ============================================================================
-- Storage: org-logos bucket (public read, SUPER_ADMIN write)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('org-logos', 'org-logos', true)
on conflict (id) do nothing;

drop policy if exists "org_logos_public_read" on storage.objects;
create policy "org_logos_public_read" on storage.objects for select
  using (bucket_id = 'org-logos');

drop policy if exists "org_logos_super_admin_write" on storage.objects;
create policy "org_logos_super_admin_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'org-logos' and public.current_role() = 'SUPER_ADMIN');

drop policy if exists "org_logos_super_admin_update" on storage.objects;
create policy "org_logos_super_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'org-logos' and public.current_role() = 'SUPER_ADMIN');

drop policy if exists "org_logos_super_admin_delete" on storage.objects;
create policy "org_logos_super_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'org-logos' and public.current_role() = 'SUPER_ADMIN');

-- ============================================================================
-- Realtime: live updates for submissions, students, orgs, profiles
-- ============================================================================
do $$ begin
  alter publication supabase_realtime add table public.student_submissions;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.students;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.organizations;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; end $$;
