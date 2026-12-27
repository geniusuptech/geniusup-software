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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface StudentRow {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  cohort: string | null;
  submission_token: string;
  token_expires_at: string | null;
  organizations:
    | { id: string; name: string; slug: string; logo_url: string | null; is_active: boolean }
    | { id: string; name: string; slug: string; logo_url: string | null; is_active: boolean }[]
    | null;
}

function publicPayload(student: StudentRow) {
  const org = Array.isArray(student.organizations) ? student.organizations[0] : student.organizations;
  return {
    organization: org
      ? { name: org.name, slug: org.slug, logo_url: org.logo_url }
      : null,
    student: {
      first_name: student.first_name,
      last_name: student.last_name,
      cohort: student.cohort,
    },
    token_expires_at: student.token_expires_at,
  };
}

async function loadByToken(token: string) {
  const admin = createAdminClient();
  if (!UUID_RE.test(token)) {
    return { error: 'Invalid submission link', status: 400 } as const;
  }

  const { data: student, error } = await admin
    .from('students')
    .select(
      'id, organization_id, first_name, last_name, cohort, submission_token, token_expires_at, organizations(id, name, slug, logo_url, is_active)',
    )
    .eq('submission_token', token)
    .maybeSingle();

  if (error || !student) return { error: 'Submission link not found', status: 404 } as const;

  const typed = student as unknown as StudentRow;
  const org = Array.isArray(typed.organizations) ? typed.organizations[0] : typed.organizations;

  if (!org || !org.is_active) {
    return { error: 'This organization is not accepting submissions', status: 403 } as const;
  }
  if (typed.token_expires_at && new Date(typed.token_expires_at).getTime() < Date.now()) {
    return { error: 'This submission link has expired', status: 410 } as const;
  }

  return { admin, student: typed } as const;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();

  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const token = (url.searchParams.get('token') ?? '').trim();
      if (!token) return json({ error: 'Token is required' }, 400);

      const result = await loadByToken(token);
      if ('error' in result) return json({ error: result.error }, result.status);
      return json(publicPayload(result.student));
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const token = String(body?.token ?? '').trim();
      if (!token) return json({ error: 'Token is required' }, 400);

      const result = await loadByToken(token);
      if ('error' in result) return json({ error: result.error }, result.status);

      const marksJson =
        body?.marks_json && typeof body.marks_json === 'object' && !Array.isArray(body.marks_json)
          ? body.marks_json
          : {};
      const semesterValue = (marksJson as { semester?: unknown }).semester;
      if (typeof semesterValue === 'string' && semesterValue.trim()) {
        (marksJson as Record<string, unknown>).semester = semesterValue.trim().slice(0, 120);
      } else {
        delete (marksJson as Record<string, unknown>).semester;
      }
      const notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 2000) : null;
      const proof =
        typeof body?.proof === 'string' && /^(data:image\/|data:application\/pdf)/.test(body.proof)
          ? body.proof.slice(0, 8000000)
          : null;

      const { data: submission, error: insertError } = await result.admin
        .from('student_submissions')
        .insert({
          organization_id: result.student.organization_id,
          student_id: result.student.id,
          submitted_by_token: true,
          marks_json: marksJson,
          notes: notes || null,
          proof,
        })
        .select('id, submitted_at')
        .single();

      if (insertError || !submission) {
        return json({ error: insertError?.message ?? 'Failed to save submission' }, 500);
      }

      const { error: reminderResetError } = await result.admin
        .from('students')
        .update({ pending_reminder_count: 0 })
        .eq('id', result.student.id);
      if (reminderResetError) {
        console.error('Failed to reset pending reminder count:', reminderResetError.message);
      }

      return json({
        success: true,
        submission_id: submission.id,
        submitted_at: submission.submitted_at,
        ...publicPayload(result.student),
      });
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('submit-student-marks error:', err);
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
