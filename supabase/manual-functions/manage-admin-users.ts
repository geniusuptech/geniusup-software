// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function preflight(): Response {
  return new Response('ok', { headers: corsHeaders });
}

function createAdminClient() {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
    Deno.env.get('SUPABASE_SECRET_KEY') ??
    '';
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

type AdminClient = ReturnType<typeof createAdminClient>;

function getBearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

interface Caller {
  user: { id: string; email?: string };
  profile: {
    id: string;
    organization_id: string | null;
    role: 'SUPER_ADMIN' | 'ORG_ADMIN' | 'COORDINATOR';
    first_name: string;
    last_name: string;
    email: string;
    status: 'ACTIVE' | 'INVITED' | 'DISABLED';
  };
}

async function getCaller(
  req: Request,
  admin: AdminClient,
): Promise<{ caller?: Caller; error?: string; status?: number }> {
  const token = getBearerToken(req);
  if (!token) return { error: 'Missing authorization header', status: 401 };

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return { error: 'Invalid session', status: 401 };

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, organization_id, role, first_name, last_name, email, status')
    .eq('id', userData.user.id)
    .single();

  if (profileError || !profile) return { error: 'Profile not found', status: 403 };
  if (profile.status !== 'ACTIVE') return { error: 'Account is disabled', status: 403 };

  return { caller: { user: userData.user, profile } };
}

function appOrigin(req: Request, fallback?: string): string {
  const configured = Deno.env.get('APP_URL');
  const origin = configured || fallback || new URL(req.url).origin;
  return origin.replace(/\/$/, '');
}

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let out = '';
  for (const b of bytes) out += chars[b % chars.length];
  return `Gu-${out}!7`;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFromName(value: string): string {
  return value
    .replace(/[<>"',;\r\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function extractFromAddress(configured: string): string {
  const match = configured.match(/<([^>]+)>/);
  return (match?.[1] ?? configured).trim();
}

function buildFromAddress(displayName = 'GeniusOS'): string {
  const configured = Deno.env.get('REMINDER_FROM_EMAIL') ?? 'GeniusOS <onboarding@resend.dev>';
  const address = extractFromAddress(configured);
  if (address.toLowerCase() === 'onboarding@resend.dev') return configured;
  const safeName = sanitizeFromName(displayName) || 'GeniusOS';
  return `${safeName} via GeniusOS <${address}>`;
}

async function sendAccountEmail(params: {
  to: string;
  name: string;
  email: string;
  tempPassword: string;
  loginUrl: string;
  organizationName?: string | null;
  logoUrl?: string | null;
  platformLogoUrl?: string | null;
  kind?: 'credentials' | 'reset';
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return { ok: false, error: 'RESEND_API_KEY is not configured' };

  const kind = params.kind ?? 'credentials';
  const orgName = params.organizationName?.trim() || 'GeniusOS';
  const firstName = escapeHtml(params.name.trim().split(/\s+/)[0] || params.name);
  const safeOrg = escapeHtml(orgName);
  const safeEmail = escapeHtml(params.email);
  const safePassword = escapeHtml(params.tempPassword);
  const safeLogin = escapeHtml(params.loginUrl);
  const origin = (() => {
    try {
      return new URL(params.loginUrl).origin;
    } catch {
      return '';
    }
  })();
  const rawPlatformLogoUrl = params.platformLogoUrl || (origin ? `${origin}/logo.png` : '');
  const platformLogoUrl = escapeHtml(rawPlatformLogoUrl);
  const logoUrl = escapeHtml(params.logoUrl || rawPlatformLogoUrl);
  const subject = kind === 'reset'
    ? `${orgName} — your password reset`
    : `${orgName} — your account credentials`;

  const html = `<!doctype html>
<html><body style="margin:0;padding:32px 12px;background:#F3F6FB;font-family:Inter,Arial,sans-serif;color:#0F172A;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;"><tr><td style="background:#fff;border:1px solid #E6ECF5;border-radius:24px;overflow:hidden;">
<div style="background:linear-gradient(135deg,#1E71B8,#155c95);padding:28px 32px;"><table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td valign="middle"><img src="${logoUrl}" alt="${safeOrg}" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:contain;background:#fff;border-radius:16px;padding:8px;" /></td>
<td valign="middle" style="padding-left:16px;color:#fff;"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.82;font-weight:700;">${kind === 'reset' ? 'Password Reset' : 'Account Credentials'}</div><div style="font-size:22px;font-weight:800;">${safeOrg}</div></td>
</tr></table></div>
<div style="padding:34px 32px;">
<h1 style="margin:0 0 14px;font-size:28px;color:#0F172A;">Hi ${firstName},</h1>
<p style="margin:0 0 22px;font-size:16px;line-height:1.7;color:#334155;">${kind === 'reset' ? 'We received a request to reset your password.' : 'Your account has been created.'} Use the temporary password below to sign in, then change it immediately.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;"><tr><td style="padding:16px;background:#F8FAFC;border:1px solid #E6ECF5;border-radius:16px;">
<p style="margin:0 0 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#64748B;font-weight:800;">Email</p><p style="margin:0 0 14px;font-size:15px;font-weight:700;">${safeEmail}</p>
<p style="margin:0 0 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#64748B;font-weight:800;">Temporary password</p><p style="margin:0 0 14px;font-size:15px;font-family:Consolas,monospace;font-weight:800;word-break:break-all;">${safePassword}</p>
<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 0;"><tr><td style="border-radius:999px;background:#1E71B8;"><a href="${safeLogin}" style="display:inline-block;padding:12px 22px;color:#fff;font-size:14px;font-weight:700;text-decoration:none;">Sign in to GeniusOS</a></td></tr></table>
</td></tr></table>
<p style="margin:0;font-size:13px;color:#94A3B8;">If you did not request this, please contact your administrator.</p>
</div>
<div style="padding:20px 32px;border-top:1px solid #EEF2F7;background:#FBFCFE;"><table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td valign="middle" style="padding-right:10px;"><img src="${platformLogoUrl}" alt="GeniusOS" width="22" height="22" style="display:block;width:22px;height:22px;object-fit:contain;" /></td>
<td valign="middle" style="font-size:12px;color:#64748B;">Powered by <strong style="color:#1E71B8;">GeniusOS</strong></td>
</tr></table></div>
</td></tr></table></body></html>`;

  const text = `Hi ${params.name},\n\n${kind === 'reset' ? 'We received a request to reset your password.' : 'Your account has been created.'} Use the temporary password below to sign in, then change it immediately.\n\nEmail: ${params.email}\nTemporary password: ${params.tempPassword}\nSign in using the button in this email.\n\nIf you did not request this, please contact your administrator.\n\nPowered by GeniusOS`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: buildFromAddress(orgName),
      to: [params.to],
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    return { ok: false, error: `Email provider error (${res.status}): ${body.slice(0, 300)}` };
  }
  return { ok: true };
}

// @ts-nocheck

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
      const organizationName = organization?.name ?? 'GeniusOS';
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
      let organizationName = 'GeniusOS';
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
