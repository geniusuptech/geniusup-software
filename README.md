# GeniusUp Dashboard

Multi-tenant React dashboard with Supabase auth, RLS-scoped data, role-gated org-admin/coordinator views, and passwordless student submission links.

## Stack

- React + Vite
- Supabase (auth, Postgres, realtime, Edge Functions, storage)
- Role model: `SUPER_ADMIN`, `ORG_ADMIN`, `COORDINATOR`
- Students are passwordless; they submit via private `submission_token` links emailed to them

## Getting started

1. Copy `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. `npm install`
3. `npm run dev`
4. Or `npm run build` for production output in `dist/`

## Login flow

- Unified email/password login for org admins and coordinators.
- Optional org branding by appending `?org=<slug>` to the login URL.
- If a profile has `must_change_password`, the app redirects to Change Password before the dashboard.

## Role views

- Super Admin: org matrix + org CSV importer (Copy + WhatsApp credential output).
- Org Admin: student CSV importer with coordinator matching/flagging, Add Student, Copy Link / Resend Link, coordinator management, Settings.
- Coordinator: strictly scoped to `coordinator_id = user.id`, Copy Link / Resend Link, Settings.
- Public student submission route: `/submit/:token`, served via SPA `_redirects`.

## Multi-tenant isolation

- All tenant tables are scoped with `organization_id`.
- RLS and helper functions read `organization_id`/`role` from JWT/profile.
- Client queries and realtime subscriptions add explicit scoping in addition to RLS.

## Supabase backend

- Migration: `supabase/migrations/20261223_multi_tenant_init.sql`
- Client + auth layer: `services/supabase.ts`, `services/authService.tsx`
- Edge Functions:
  - `bulk-onboard-orgs`
  - `manage-coordinators`
  - `submit-student-marks`
  - `send-submission-reminders`
- Supabase config: `supabase/config.toml`

## Checkpoint

### Done

- Multi-tenant Supabase schema, RLS, and helper functions.
- Supabase client, auth provider, sign-in, sign-out, change password, profile update.
- Role-gated app shell and navigation.
- Login, Change Password, Submit, Dashboard, Students, Coordinators, Organizations, Settings pages.
- Student mark-detail view with performance stats and subject marks.
- Student CSV import with preview, coordinator matching, flagging, and initial link emails.
- Copy Link / Resend Link for student submission links.
- Replaced localStorage DataManager with Supabase queries + realtime subscriptions on `student_submissions`.
- Removed old mock partner/student dashboards and legacy components/pages that did not fit the passwordless/role model.
- Build passes: `npm run build` exit 0.

### Still needs finishing

- CoordinatorsPage action wiring to Supabase + `manage-coordinators` Edge Function (create / reset password / disable + reassign).
- OrganizationsPage org CSV importer backed by `bulk-onboard-orgs` (Copy + WhatsApp credential output).
- Optional browser visual check of login and role dashboards.
- Deploy pipeline details for Supabase + Vite host.
- Optional tests around auth, role gating, and CSV import.

## Environment notes

- `.env` should hold the Supabase publishable key only.
- Edge Functions use service-role / secret keys internally via Supabase project env.
- Resend-based reminder/onboarding emails require `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `CRON_SECRET`, and optional `APP_URL`.
