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

interface OrgRow {
  org_name?: string;
  org_slug?: string;
  logo_url?: string;
  admin_first_name?: string;
  admin_last_name?: string;
  admin_email?: string;
}

interface Credential {
  org_name: string;
  slug: string;
  email: string;
  temp_password: string;
  login_url: string;
  email_sent?: boolean;
  email_error?: string;
}

interface RowError {
  row: number;
  org_name?: string;
  admin_email?: string;
  reason: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createAdminClient();

  try {
    const auth = await getCaller(req, admin);
    if (!auth.caller) return json({ error: auth.error }, auth.status ?? 401);
    if (auth.caller.profile.role !== 'SUPER_ADMIN') {
      return json({ error: 'Only super admins can onboard organizations' }, 403);
    }

    const body = await req.json().catch(() => null);
    const rows: OrgRow[] = Array.isArray(body?.rows) ? body.rows : [];
    if (rows.length === 0) return json({ error: 'No rows supplied' }, 400);

    const origin = appOrigin(req, body?.origin);
    const credentials: Credential[] = [];
    const errors: RowError[] = [];

    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i] ?? {};
      const orgName = String(raw.org_name ?? '').trim();
      const slug = String(raw.org_slug ?? '').trim().toLowerCase();
      const logoUrl = String(raw.logo_url ?? '').trim();
      const firstName = String(raw.admin_first_name ?? '').trim();
      const lastName = String(raw.admin_last_name ?? '').trim();
      const email = String(raw.admin_email ?? '').trim().toLowerCase();

      if (!orgName || !slug || !firstName || !lastName || !email) {
        errors.push({ row: i + 1, org_name: orgName, admin_email: email, reason: 'Missing required fields' });
        continue;
      }
      if (!isValidSlug(slug)) {
        errors.push({ row: i + 1, org_name: orgName, admin_email: email, reason: 'Invalid slug (use lowercase letters, numbers, hyphens)' });
        continue;
      }
      if (!isValidEmail(email)) {
        errors.push({ row: i + 1, org_name: orgName, admin_email: email, reason: 'Invalid admin email' });
        continue;
      }

      try {
        // Upsert organization by slug.
        let organizationId: string;
        const { data: existingOrg } = await admin
          .from('organizations')
          .select('id, logo_url')
          .eq('slug', slug)
          .maybeSingle();

        if (existingOrg) {
          const update: Record<string, unknown> = { name: orgName };
          if (logoUrl) update.logo_url = logoUrl;
          const { error } = await admin.from('organizations').update(update).eq('id', existingOrg.id);
          if (error) throw new Error(error.message);
          organizationId = existingOrg.id;
        } else {
          const { data: inserted, error } = await admin
            .from('organizations')
            .insert({ name: orgName, slug, logo_url: logoUrl || null, is_active: true })
            .select('id')
            .single();
          if (error || !inserted) throw new Error(error?.message ?? 'Failed to create organization');
          organizationId = inserted.id;
        }

        const tempPassword = generateTempPassword();

        // Reuse an existing auth user if the email is already registered.
        const { data: existingProfile } = await admin
          .from('profiles')
          .select('id, role')
          .eq('email', email)
          .maybeSingle();

        let userId: string;
        if (existingProfile?.role === 'SUPER_ADMIN') {
          throw new Error('This email belongs to a super admin and cannot be used for an organization admin');
        }
        if (existingProfile) {
          userId = existingProfile.id;
          const { error: authError } = await admin.auth.admin.updateUserById(userId, {
            password: tempPassword,
            email_confirm: true,
          });
          if (authError) throw new Error(authError.message);

          const { error: profileError } = await admin
            .from('profiles')
            .update({
              organization_id: organizationId,
              role: 'ORG_ADMIN',
              first_name: firstName,
              last_name: lastName,
              must_change_password: true,
              status: 'ACTIVE',
            })
            .eq('id', userId);
          if (profileError) throw new Error(profileError.message);
        } else {
          const { data: created, error: createError } = await admin.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: { first_name: firstName, last_name: lastName },
          });
          if (createError || !created?.user) {
            throw new Error(createError?.message ?? 'Failed to create admin user');
          }
          userId = created.user.id;

          const { error: profileError } = await admin.from('profiles').insert({
            id: userId,
            organization_id: organizationId,
            role: 'ORG_ADMIN',
            first_name: firstName,
            last_name: lastName,
            email,
            must_change_password: true,
            status: 'ACTIVE',
          });
          if (profileError) {
            await admin.auth.admin.deleteUser(userId);
            throw new Error(profileError.message);
          }
        }

        const credentialLoginUrl = `${origin}/?org=${encodeURIComponent(slug)}`;
        const displayName = `${firstName} ${lastName}`.trim();
        const emailLogoUrl = logoUrl || existingOrg?.logo_url || null;
        const emailResult = await sendAccountEmail({
          to: email,
          name: displayName,
          email,
          tempPassword,
          loginUrl: credentialLoginUrl,
          organizationName: orgName,
          logoUrl: emailLogoUrl,
          platformLogoUrl: `${origin}/logo.png`,
          kind: 'credentials',
        });
        if (!emailResult.ok) console.error('Org admin credentials email failed:', emailResult.error);

        credentials.push({
          org_name: orgName,
          slug,
          email,
          temp_password: tempPassword,
          login_url: credentialLoginUrl,
          email_sent: emailResult.ok,
          email_error: emailResult.ok ? undefined : emailResult.error,
        });
      } catch (err) {
        errors.push({
          row: i + 1,
          org_name: orgName,
          admin_email: email,
          reason: err instanceof Error ? err.message : 'Unexpected error',
        });
      }
    }

    const { error: batchError } = await admin.from('csv_import_batches').insert({
      import_type: 'ORGANIZATIONS',
      organization_id: null,
      uploaded_by: auth.caller.user.id,
      total_rows: rows.length,
      matched_rows: credentials.length,
      failed_rows: errors.length,
    });
    if (batchError) console.error('Failed to record import batch:', batchError.message);

    return json({
      credentials,
      errors,
      total: rows.length,
      succeeded: credentials.length,
      failed: errors.length,
    });
  } catch (err) {
    console.error('bulk-onboard-orgs error:', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
