// @ts-nocheck
import { json, preflight } from '../_shared/cors.ts';
import { sendAccountEmail } from '../_shared/email.ts';
import {
  appOrigin,
  createAdminClient,
  generateTempPassword,
  isValidEmail,
} from '../_shared/supabase.ts';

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
