// @ts-nocheck
import { corsHeaders, json, preflight } from '../_shared/cors.ts';
import { sendAccountEmail } from '../_shared/email.ts';
import {
  appOrigin,
  createAdminClient,
  generateTempPassword,
  getCaller,
  isValidEmail,
  isValidSlug,
} from '../_shared/supabase.ts';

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
