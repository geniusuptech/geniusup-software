// Seed production accounts for the GeniusUp dashboard.
//
// Creates auth users + profiles directly via the Supabase Admin API.
// Requires the service-role key — never commit it.
//
// Usage:
//   SUPABASE_URL=https://<ref>.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
//   node scripts/seed-accounts.mjs
//
// Optional overrides: SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD,
// ORG_ADMIN_EMAIL, ORG_ADMIN_PASSWORD, COORDINATOR_EMAIL,
// COORDINATOR_PASSWORD, DEMO_ORG_NAME, DEMO_ORG_SLUG.
// Passwords default to random values printed once at the end.

import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const tempPassword = () => randomBytes(9).toString('base64url');

const SUPER_ADMIN_EMAIL = (process.env.SUPABASE_SUPER_ADMIN_EMAIL ?? 'kimnanuseb@gmail.com').toLowerCase();
const SUPER_ADMIN_PASSWORD = process.env.SUPABASE_SUPER_ADMIN_PASSWORD ?? tempPassword();
const ORG_ADMIN_EMAIL = (process.env.SUPABASE_ORG_ADMIN_EMAIL ?? 'admin@geniusup.co.za').toLowerCase();
const ORG_ADMIN_PASSWORD = process.env.SUPABASE_ORG_ADMIN_PASSWORD ?? tempPassword();
const COORDINATOR_EMAIL = (process.env.SUPABASE_COORDINATOR_EMAIL ?? 'coordinator@geniusup.co.za').toLowerCase();
const COORDINATOR_PASSWORD = process.env.SUPABASE_COORDINATOR_PASSWORD ?? tempPassword();
const ORG_NAME = process.env.DEMO_ORG_NAME ?? 'GeniusUp Demo';
const ORG_SLUG = (process.env.DEMO_ORG_SLUG ?? 'geniusup-demo').toLowerCase();

async function upsertProfile(profile) {
  const { error } = await supabase.from('profiles').upsert(profile, { onConflict: 'id' });
  if (error) throw new Error(`profile upsert failed for ${profile.email}: ${error.message}`);
}

async function ensureAuthUser(email, password, firstName, lastName) {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
    });
    if (error) throw new Error(`auth update failed for ${email}: ${error.message}`);
    return existing.id;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: firstName, last_name: lastName },
  });
  if (error || !data?.user) throw new Error(`auth create failed for ${email}: ${error?.message}`);
  return data.user.id;
}

// 1. Demo organization for the org-admin/coordinator accounts.
let { data: org, error: orgError } = await supabase
  .from('organizations')
  .select('id')
  .eq('slug', ORG_SLUG)
  .maybeSingle();
if (orgError) throw orgError;
if (!org) {
  const { data: inserted, error } = await supabase
    .from('organizations')
    .insert({ name: ORG_NAME, slug: ORG_SLUG, is_active: true })
    .select('id')
    .single();
  if (error) throw new Error(`org insert failed: ${error.message}`);
  org = inserted;
}
console.log(`Organization ready: ${ORG_NAME} (${ORG_SLUG})`);

// 2. SUPER_ADMIN — platform owner, no organization.
const superId = await ensureAuthUser(SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, 'Kim', 'Nanuseb');
await upsertProfile({
  id: superId,
  organization_id: null,
  role: 'SUPER_ADMIN',
  first_name: 'Kim',
  last_name: 'Nanuseb',
  email: SUPER_ADMIN_EMAIL,
  must_change_password: false,
  status: 'ACTIVE',
});
console.log(`SUPER_ADMIN ready: ${SUPER_ADMIN_EMAIL}`);

// 3. ORG_ADMIN — admin of the demo organization.
const adminId = await ensureAuthUser(ORG_ADMIN_EMAIL, ORG_ADMIN_PASSWORD, 'Org', 'Admin');
await upsertProfile({
  id: adminId,
  organization_id: org.id,
  role: 'ORG_ADMIN',
  first_name: 'Org',
  last_name: 'Admin',
  email: ORG_ADMIN_EMAIL,
  must_change_password: false,
  status: 'ACTIVE',
});
console.log(`ORG_ADMIN ready: ${ORG_ADMIN_EMAIL}`);

// 4. COORDINATOR — student coordinator inside the demo organization.
const coordId = await ensureAuthUser(COORDINATOR_EMAIL, COORDINATOR_PASSWORD, 'Sam', 'Coordinator');
await upsertProfile({
  id: coordId,
  organization_id: org.id,
  role: 'COORDINATOR',
  first_name: 'Sam',
  last_name: 'Coordinator',
  email: COORDINATOR_EMAIL,
  must_change_password: false,
  status: 'ACTIVE',
});
console.log(`COORDINATOR ready: ${COORDINATOR_EMAIL}`);

console.log('\n=== Login credentials (save these — shown once) ===');
console.log(`SUPER_ADMIN   ${SUPER_ADMIN_EMAIL}  /  ${SUPER_ADMIN_PASSWORD}`);
console.log(`ORG_ADMIN     ${ORG_ADMIN_EMAIL}  /  ${ORG_ADMIN_PASSWORD}`);
console.log(`COORDINATOR   ${COORDINATOR_EMAIL}  /  ${COORDINATOR_PASSWORD}`);
console.log(`Org login URL: <app-url>/?org=${ORG_SLUG}`);
