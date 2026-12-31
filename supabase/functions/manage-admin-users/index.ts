// @ts-nocheck
import { json, preflight } from '../_shared/cors.ts';
import { sendAccountEmail } from '../_shared/email.ts';
import {
  appOrigin,
  createAdminClient,
  generateTempPassword,
  getCaller,
  isValidEmail,
} from '../_shared/supabase.ts';

const ADMIN_ROLES = new Set(['ORG_ADMIN', 'SUPER_ADMIN']);
const MEMBERSHIP_STATUSES = new Set(['ACTIVE', 'INVITED', 'DISABLED']);

function loginUrl(origin: string, slug?: string | null): string {
  return slug ? `${origin}/?org=${encodeURIComponent(slug)}` : origin;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createAdminClient();

  try {
    const auth = await getCaller(req, admin);
    if (!auth.caller) return json({ error: auth.error }, auth.status ?? 401);
    if (auth.caller.profile.role !== 'SUPER_ADMIN') {
      return json({ error: 'Only super admins can manage admin accounts' }, 403);
    }

    const body = await req.json().catch(() => null);
    const action = String(body?.action ?? '');
    const origin = appOrigin(req, body?.origin);

    if (action === 'create') {
      const targetRole = String(body?.target_role ?? '').toUpperCase();
      const firstName = String(body?.first_name ?? '').trim();
      const lastName = String(body?.last_name ?? '').trim();
      const email = String(body?.email ?? '').trim().toLowerCase();
      const organizationId = body?.organization_id ? String(body.organization_id) : null;

      if (!ADMIN_ROLES.has(targetRole)) {
        return json({ error: 'target_role must be ORG_ADMIN or SUPER_ADMIN' }, 400);
      }
      if (!firstName || !lastName || !email) {
        return json({ error: 'First name, last name and email are required' }, 400);
      }
      if (!isValidEmail(email)) return json({ error: 'Invalid email address' }, 400);
      if (targetRole === 'ORG_ADMIN' && !organizationId) {
        return json({ error: 'organization_id is required for organization admins' }, 400);
      }
      if (targetRole === 'SUPER_ADMIN' && organizationId) {
        return json({ error: 'Super admins cannot belong to an organization' }, 400);
      }

      let organization: { name: string; slug: string; logo_url: string | null } | null = null;
      if (organizationId) {
        const { data: org, error: orgError } = await admin
          .from('organizations')
          .select('name, slug, logo_url')
          .eq('id', organizationId)
          .maybeSingle();
        if (orgError) return json({ error: orgError.message }, 400);
        if (!org) return json({ error: 'Organization not found' }, 404);
        organization = org;
      }
      const organizationSlug = organization?.slug ?? null;
      const organizationName = organization?.name ?? 'GeniusUp';
      const organizationLogoUrl = organization?.logo_url ?? null;

      const { data: existingProfile } = await admin
        .from('profiles')
        .select('id')
        .eq('email', email)
        .maybeSingle();
      if (existingProfile) return json({ error: 'A user with this email already exists' }, 409);

      const tempPassword = generateTempPassword();
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { first_name: firstName, last_name: lastName },
      });
      if (createError || !created?.user) {
        return json({ error: createError?.message ?? 'Failed to create admin account' }, 400);
      }

      const { data: profile, error: profileError } = await admin
        .from('profiles')
        .insert({
          id: created.user.id,
          organization_id: targetRole === 'ORG_ADMIN' ? organizationId : null,
          role: targetRole,
          first_name: firstName,
          last_name: lastName,
          email,
          must_change_password: true,
          status: 'ACTIVE',
        })
        .select('*')
        .single();

      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: profileError.message }, 400);
      }

      const credentialsLoginUrl = loginUrl(origin, organizationSlug);
      const displayName = `${firstName} ${lastName}`.trim();
      const emailResult = await sendAccountEmail({
        to: email,
        name: displayName,
        email,
        tempPassword,
        loginUrl: credentialsLoginUrl,
        organizationName,
        logoUrl: organizationLogoUrl,
        platformLogoUrl: `${origin}/logo.png`,
        kind: 'credentials',
      });
      if (!emailResult.ok) console.error('Admin credentials email failed:', emailResult.error);

      return json({
        admin: profile,
        credentials: {
          email,
          temp_password: tempPassword,
          login_url: credentialsLoginUrl,
        },
        email_sent: emailResult.ok,
        email_error: emailResult.ok ? undefined : emailResult.error,
      });
    }

    const profileId = String(body?.profile_id ?? '');
    if (!profileId) return json({ error: 'profile_id is required' }, 400);

    const { data: target, error: targetError } = await admin
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .maybeSingle();
    if (targetError) return json({ error: targetError.message }, 400);
    if (!target || !ADMIN_ROLES.has(target.role)) {
      return json({ error: 'Admin account not found' }, 404);
    }
    if (action === 'reset_password') {
      const tempPassword = generateTempPassword();
      const { error: authError } = await admin.auth.admin.updateUserById(target.id, {
        password: tempPassword,
      });
      if (authError) return json({ error: authError.message }, 400);

      const { error: profileError } = await admin
        .from('profiles')
        .update({ must_change_password: true })
        .eq('id', target.id);
      if (profileError) return json({ error: profileError.message }, 400);

      let slug: string | null = null;
      let organizationName = 'GeniusUp';
      let organizationLogoUrl: string | null = null;
      if (target.organization_id) {
        const { data: org } = await admin
          .from('organizations')
          .select('name, slug, logo_url')
          .eq('id', target.organization_id)
          .maybeSingle();
        slug = org?.slug ?? null;
        organizationName = org?.name ?? organizationName;
        organizationLogoUrl = org?.logo_url ?? null;
      }
      const resetLoginUrl = loginUrl(origin, slug);
      const displayName = `${target.first_name} ${target.last_name}`.trim() || target.email;
      const emailResult = await sendAccountEmail({
        to: target.email,
        name: displayName,
        email: target.email,
        tempPassword,
        loginUrl: resetLoginUrl,
        organizationName,
        logoUrl: organizationLogoUrl,
        platformLogoUrl: `${origin}/logo.png`,
        kind: 'reset',
      });
      if (!emailResult.ok) console.error('Admin reset email failed:', emailResult.error);

      return json({
        admin_id: target.id,
        email: target.email,
        temp_password: tempPassword,
        login_url: resetLoginUrl,
        email_sent: emailResult.ok,
        email_error: emailResult.ok ? undefined : emailResult.error,
      });
    }

    if (action !== 'update') return json({ error: `Unknown action: ${action}` }, 400);

    const firstName = body?.first_name === undefined ? undefined : String(body.first_name).trim();
    const lastName = body?.last_name === undefined ? undefined : String(body.last_name).trim();
    const email = body?.email === undefined ? undefined : String(body.email).trim().toLowerCase();
    const status = body?.status === undefined ? undefined : String(body.status).toUpperCase();

    if (firstName !== undefined && !firstName) return json({ error: 'First name cannot be empty' }, 400);
    if (lastName !== undefined && !lastName) return json({ error: 'Last name cannot be empty' }, 400);
    if (email !== undefined && !isValidEmail(email)) return json({ error: 'Invalid email address' }, 400);
    if (status !== undefined && !MEMBERSHIP_STATUSES.has(status)) {
      return json({ error: 'Invalid account status' }, 400);
    }
    if (firstName === undefined && lastName === undefined && email === undefined && status === undefined) {
      return json({ error: 'No changes supplied' }, 400);
    }

    const emailChanged = email !== undefined && email !== target.email;
    if (emailChanged) {
      const { data: emailOwner } = await admin
        .from('profiles')
        .select('id')
        .eq('email', email)
        .neq('id', target.id)
        .maybeSingle();
      if (emailOwner) return json({ error: 'A user with this email already exists' }, 409);
    }

    const disablingSelf = target.id === auth.caller.user.id && status !== undefined && status !== 'ACTIVE';
    if (disablingSelf) return json({ error: 'You cannot disable your own account' }, 400);

    const deactivating = status !== undefined && status !== 'ACTIVE' && target.status === 'ACTIVE';
    if (deactivating) {
      let activeQuery = admin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', target.role)
        .eq('status', 'ACTIVE')
        .neq('id', target.id);
      if (target.role === 'ORG_ADMIN') activeQuery = activeQuery.eq('organization_id', target.organization_id);
      const { count, error: countError } = await activeQuery;
      if (countError) return json({ error: countError.message }, 400);
      if ((count ?? 0) === 0) {
        return json({ error: `Cannot disable the last active ${target.role === 'SUPER_ADMIN' ? 'super admin' : 'organization admin'}` }, 400);
      }
    }

    if (emailChanged) {
      const { error: authError } = await admin.auth.admin.updateUserById(target.id, {
        email,
        email_confirm: true,
      });
      if (authError) return json({ error: authError.message }, 400);
    }

    const patch: Record<string, unknown> = {};
    if (firstName !== undefined) patch.first_name = firstName;
    if (lastName !== undefined) patch.last_name = lastName;
    if (emailChanged) patch.email = email;
    if (status !== undefined) patch.status = status;

    const { data: updatedProfile, error: updateError } = await admin
      .from('profiles')
      .update(patch)
      .eq('id', target.id)
      .select('*')
      .single();

    if (updateError) {
      if (emailChanged) {
        await admin.auth.admin.updateUserById(target.id, {
          email: target.email,
          email_confirm: true,
        });
      }
      return json({ error: updateError.message }, 400);
    }

    if (status !== undefined && status !== target.status) {
      const { error: banError } = await admin.auth.admin.updateUserById(target.id, {
        ban_duration: status === 'DISABLED' ? '876000h' : 'none',
      });
      if (banError) console.error('Failed to update admin auth ban status:', banError.message);
    }

    return json({ admin: updatedProfile });
  } catch (err) {
    console.error('manage-admin-users error:', err);
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
