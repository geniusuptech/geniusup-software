// @ts-nocheck
import { json, preflight } from '../_shared/cors.ts';
import {
  appOrigin,
  createAdminClient,
  generateTempPassword,
  getCaller,
  isValidEmail,
} from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createAdminClient();

  try {
    const auth = await getCaller(req, admin);
    if (!auth.caller) return json({ error: auth.error }, auth.status ?? 401);

    const caller = auth.caller;
    if (caller.profile.role !== 'ORG_ADMIN') {
      return json({ error: 'Only organization admins can manage coordinators' }, 403);
    }
    if (!caller.profile.organization_id) {
      return json({ error: 'Organization not found for this account' }, 400);
    }

    const organizationId = caller.profile.organization_id;
    const body = await req.json().catch(() => null);
    const action = String(body?.action ?? '');
    const origin = appOrigin(req, body?.origin);

    if (action === 'create') {
      const firstName = String(body?.first_name ?? '').trim();
      const lastName = String(body?.last_name ?? '').trim();
      const email = String(body?.email ?? '').trim().toLowerCase();

      if (!firstName || !lastName || !email) {
        return json({ error: 'First name, last name and email are required' }, 400);
      }
      if (!isValidEmail(email)) return json({ error: 'Invalid email address' }, 400);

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
        return json({ error: createError?.message ?? 'Failed to create coordinator account' }, 400);
      }

      const { data: profile, error: profileError } = await admin
        .from('profiles')
        .insert({
          id: created.user.id,
          organization_id: organizationId,
          role: 'COORDINATOR',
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

      const { data: org } = await admin
        .from('organizations')
        .select('slug')
        .eq('id', organizationId)
        .maybeSingle();

      return json({
        coordinator: profile,
        credentials: {
          email,
          temp_password: tempPassword,
          login_url: `${origin}/?org=${encodeURIComponent(org?.slug ?? '')}`,
        },
      });
    }

    if (action === 'reset_password') {
      const coordinatorId = String(body?.coordinator_id ?? '');
      if (!coordinatorId) return json({ error: 'coordinator_id is required' }, 400);

      const { data: target } = await admin
        .from('profiles')
        .select('id, role, organization_id, email, status')
        .eq('id', coordinatorId)
        .maybeSingle();
      if (!target || target.role !== 'COORDINATOR' || target.organization_id !== organizationId) {
        return json({ error: 'Coordinator not found in this organization' }, 404);
      }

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

      return json({
        coordinator_id: target.id,
        email: target.email,
        temp_password: tempPassword,
      });
    }

    if (action === 'disable') {
      const coordinatorId = String(body?.coordinator_id ?? '');
      const reassignTo = body?.reassign_to_coordinator_id
        ? String(body.reassign_to_coordinator_id)
        : null;
      if (!coordinatorId) return json({ error: 'coordinator_id is required' }, 400);

      const { data: target } = await admin
        .from('profiles')
        .select('id, role, organization_id, email, status')
        .eq('id', coordinatorId)
        .maybeSingle();
      if (!target || target.role !== 'COORDINATOR' || target.organization_id !== organizationId) {
        return json({ error: 'Coordinator not found in this organization' }, 404);
      }

      if (reassignTo) {
        if (reassignTo === coordinatorId) {
          return json({ error: 'Cannot reassign students to the coordinator being disabled' }, 400);
        }
        const { data: replacement } = await admin
          .from('profiles')
          .select('id, role, organization_id, status')
          .eq('id', reassignTo)
          .maybeSingle();
        if (
          !replacement ||
          replacement.role !== 'COORDINATOR' ||
          replacement.organization_id !== organizationId ||
          replacement.status !== 'ACTIVE'
        ) {
          return json({ error: 'Reassignment target must be an active coordinator in this organization' }, 400);
        }
      }

      let reassigned = 0;
      if (reassignTo) {
        const { data: updated, error: reassignError } = await admin
          .from('students')
          .update({ coordinator_id: reassignTo })
          .eq('organization_id', organizationId)
          .eq('coordinator_id', coordinatorId)
          .select('id');
        if (reassignError) return json({ error: reassignError.message }, 400);
        reassigned = updated?.length ?? 0;
      }

      const { error: disableError } = await admin
        .from('profiles')
        .update({ status: 'DISABLED' })
        .eq('id', coordinatorId);
      if (disableError) return json({ error: disableError.message }, 400);

      // Prevent future sign-ins for the disabled account.
      const { error: banError } = await admin.auth.admin.updateUserById(coordinatorId, {
        ban_duration: '876000h',
      });
      if (banError) console.error('Failed to ban disabled coordinator auth user:', banError.message);

      return json({
        success: true,
        coordinator_id: coordinatorId,
        reassigned_students: reassigned,
        reassign_to_coordinator_id: reassignTo,
      });
    }

    if (action === 'delete') {
      const coordinatorId = String(body?.coordinator_id ?? '');
      if (!coordinatorId) return json({ error: 'coordinator_id is required' }, 400);

      const { data: target } = await admin
        .from('profiles')
        .select('id, role, organization_id')
        .eq('id', coordinatorId)
        .maybeSingle();
      if (!target || target.role !== 'COORDINATOR' || target.organization_id !== organizationId) {
        return json({ error: 'Coordinator not found in this organization' }, 404);
      }

      await admin.from('students').update({ coordinator_id: null }).eq('coordinator_id', coordinatorId);

      const { error: delError } = await admin.from('profiles').delete().eq('id', coordinatorId);
      if (delError) return json({ error: delError.message }, 400);

      const { error: authDelError } = await admin.auth.admin.deleteUser(coordinatorId);
      if (authDelError) console.error('Failed to delete coordinator auth user:', authDelError.message);

      return json({ success: true, coordinator_id: coordinatorId });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error('manage-coordinators error:', err);
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
