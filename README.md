# GeniusOS Dashboard

**GeniusOS** is the operating system for student-support organizations. It gives universities, colleges, foundations, and nonprofits one place to run student wellbeing and academic-progress programs: invite students with private submission links, collect marks, assessments, wellness ratings, notes, and evidence, then turn that activity into live dashboards, risk signals, cohort reports, and exports for leadership and funders.

The dashboard is a multi-tenant React + Vite app backed by Supabase auth, Postgres, Row Level Security, realtime updates, storage, and Edge Functions. Organizations are isolated by tenant, staff access is role-gated, and students never need staff accounts.

## What GeniusOS does

- **Student submissions** — students use personal links to submit subject marks, weighted assessments, dates, wellness ratings, notes, and proof files.
- **Staff oversight** — organization admins and coordinators review submissions, missing work, reminders, student history, evidence, and performance trends.
- **Reporting** — built-in dashboards and reports cover averages, weekly trends, cohorts, subjects, wellness, risk, and submission activity, with CSV/Excel/PDF export.
- **Account management** — super admins can manage organizations, organization admins, and super admin accounts; admins can manage students, coordinators, links, and reminders.
- **Secure by design** — Supabase RLS scopes every tenant table, privileged account actions run through service-role Edge Functions, and credential/reset emails are sent through Resend.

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

- Super Admin: org matrix + org CSV importer (Copy + WhatsApp credential output), organization admin management, and super admin account management.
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
  - `manage-admin-users`
  - `request-password-reset`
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

- CoordinatorsPage action wiring to Supabase + `manage-coordinators` Edge Function (create / reset password / disable + reassign).
- OrganizationsPage org CSV importer backed by `bulk-onboard-orgs` (Copy + WhatsApp credential output).
- Vitest coverage for CSV parsing, role-gated student scoping, and mark aggregation (`npm test`).
- Typecheck clean: `npx tsc --noEmit` exit 0; build passes: `npm run build` exit 0.

### Still needs finishing

- Optional browser visual check of login and role dashboards against a live Supabase project.

## Deployment

### Supabase backend

1. Apply the schema migration to the target project:

   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```

   The migration creates all tenant tables, RLS policies, helper functions, and the public `org-logos` storage bucket.

2. Deploy the Edge Functions:

   ```bash
   supabase functions deploy bulk-onboard-orgs
   supabase functions deploy manage-coordinators
   supabase functions deploy manage-admin-users
   supabase functions deploy request-password-reset
   supabase functions deploy submit-student-marks
   supabase functions deploy send-submission-reminders
   ```

   `verify_jwt` settings live in `supabase/config.toml` (`submit-student-marks`, `send-submission-reminders`, and `request-password-reset` are public/token-authenticated; the other functions require a user JWT).

3. Set function secrets:

   ```bash
   supabase secrets set RESEND_API_KEY=... REMINDER_FROM_EMAIL=... CRON_SECRET=... APP_URL=https://<your-app-domain>
   ```

   `APP_URL` is used to build student submission links and login URLs returned to the client.

### Vite frontend

The app is a static SPA — any host that serves `dist/` with an SPA fallback works.

- **Netlify**: `netlify.toml` is included (build `npm ci && npm run build`, publish `dist`, `/* -> /index.html` rewrite).
- **Cloudflare Pages**: `wrangler.toml` is included (`[assets] directory = "./dist"`).

Set the environment variables in the host's dashboard before building:

- `VITE_SUPABASE_URL` — project URL
- `VITE_SUPABASE_ANON_KEY` — publishable/anon key

`public/_redirects` provides the SPA fallback for hosts that read it (Netlify/Cloudflare Pages auto-detect it).

## Environment notes

- `.env` should hold the Supabase publishable key only.
- Edge Functions use service-role / secret keys internally via Supabase project env.
- Resend-based reminder/onboarding emails require `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `CRON_SECRET`, and optional `APP_URL`.
