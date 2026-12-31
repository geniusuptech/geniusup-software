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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createAdminClient();

  try {
    if (!Deno.env.get('RESEND_API_KEY')) {
      return json({ error: 'Password reset email is not configured' }, 500);
    }

    const body = await req.json().catch(() => null);
    const email = String(body?.email ?? '').trim().toLowerCase();
    const origin = appOrigin(req, body?.origin);

    if (!isValidEmail(email)) return json({ error: 'Enter a valid email address' }, 400);

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id, email, first_name, last_name, status, organization_id')
      .eq('email', email)
      .maybeSingle();
    if (profileError) return json({ error: profileError.message }, 400);

    // Keep the response generic so the endpoint does not reveal which emails exist.
    if (!profile || profile.status !== 'ACTIVE') return json({ success: true });

    let organization: { name: string; slug: string; logo_url: string | null } | null = null;
    if (profile.organization_id) {
      const { data: org } = await admin
        .from('organizations')
        .select('name, slug, logo_url')
        .eq('id', profile.organization_id)
        .maybeSingle();
      organization = org ?? null;
    }

    const tempPassword = generateTempPassword();
    const loginUrl = organization?.slug ? `${origin}/?org=${encodeURIComponent(organization.slug)}` : origin;
    const name = `${profile.first_name} ${profile.last_name}`.trim() || profile.email;

    const emailResult = await sendAccountEmail({
      to: profile.email,
      name,
      email: profile.email,
      tempPassword,
      loginUrl,
      organizationName: organization?.name ?? 'GeniusOS',
      logoUrl: organization?.logo_url ?? null,
      platformLogoUrl: `${origin}/logo.png`,
      kind: 'reset',
    });

    if (!emailResult.ok) {
      console.error('Password reset email failed:', emailResult.error);
      return json({ error: emailResult.error ?? 'Unable to send reset email' }, 502);
    }

    const { error: authError } = await admin.auth.admin.updateUserById(profile.id, {
      password: tempPassword,
    });
    if (authError) {
      return json({ error: 'Reset email sent, but the password could not be updated. Please request a new reset.' }, 500);
    }

    const { error: profileUpdateError } = await admin
      .from('profiles')
      .update({ must_change_password: true })
      .eq('id', profile.id);
    if (profileUpdateError) {
      console.error('Failed to mark password reset profile:', profileUpdateError.message);
    }

    return json({ success: true });
  } catch (err) {
    console.error('request-password-reset error:', err);
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
