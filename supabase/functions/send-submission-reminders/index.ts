import { json, preflight } from '../_shared/cors.ts';
import { appOrigin, createAdminClient, getCaller } from '../_shared/supabase.ts';

interface ReminderStudent {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  email: string;
  submission_token: string;
  last_reminder_sent_at: string | null;
  organizations: { name: string; is_active: boolean } | { name: string; is_active: boolean }[] | null;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendReminderEmail(params: {
  to: string;
  studentName: string;
  orgName: string;
  link: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return { ok: false, error: 'RESEND_API_KEY is not configured' };

  const from = Deno.env.get('REMINDER_FROM_EMAIL') ?? 'GeniusUp <onboarding@resend.dev>';
  const { to, studentName, orgName, link } = params;
  const safeName = escapeHtml(studentName);
  const safeOrg = escapeHtml(orgName);
  const safeLink = escapeHtml(link);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `${orgName} — please submit your update`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;color:#111827;line-height:1.6">
          <h2 style="color:#1E71B8;margin:0 0 12px">Hi ${safeName},</h2>
          <p>${safeOrg} is inviting you to submit your latest marks and wellness update.</p>
          <p>
            <a href="${safeLink}" style="display:inline-block;background:#1E71B8;color:#fff;padding:10px 18px;border-radius:9999px;text-decoration:none;font-weight:600">
              Submit your update
            </a>
          </p>
          <p style="font-size:13px;color:#6B7280">Or copy this link into your browser:<br />${safeLink}</p>
          <p style="font-size:13px;color:#6B7280">No password or login is needed.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { ok: false, error: `Email provider error (${res.status}): ${text.slice(0, 200)}` };
  }
  return { ok: true };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = createAdminClient();

  try {
    const body = await req.json().catch(() => ({}));
    const cronSecret = Deno.env.get('CRON_SECRET');
    const providedSecret = req.headers.get('x-cron-secret');
    const isCron = Boolean(cronSecret && providedSecret && providedSecret === cronSecret);

    let callerProfile: {
      id: string;
      organization_id: string | null;
      role: 'SUPER_ADMIN' | 'ORG_ADMIN' | 'COORDINATOR';
    } | null = null;

    if (!isCron) {
      const auth = await getCaller(req, admin);
      if (!auth.caller) return json({ error: auth.error }, auth.status ?? 401);
      callerProfile = auth.caller.profile;
    }

    const studentIds: string[] = Array.isArray(body?.student_ids)
      ? body.student_ids.map((id: unknown) => String(id)).filter(Boolean)
      : [];

    let query = admin
      .from('students')
      .select(
        'id, organization_id, first_name, last_name, email, submission_token, last_reminder_sent_at, organizations(name, is_active)',
      );

    if (studentIds.length > 0) {
      query = query.in('id', studentIds);
    }

    if (callerProfile) {
      if (callerProfile.role === 'ORG_ADMIN') {
        query = query.eq('organization_id', callerProfile.organization_id);
      } else if (callerProfile.role === 'COORDINATOR') {
        // Coordinators can only resend to their own students.
        if (studentIds.length === 0) {
          return json({ error: 'student_ids is required for coordinators' }, 400);
        }
        query = query.eq('coordinator_id', callerProfile.id);
      } else if (callerProfile.role === 'SUPER_ADMIN' && body?.organization_id) {
        query = query.eq('organization_id', String(body.organization_id));
      }
    }

    const { data: students, error: studentsError } = await query;
    if (studentsError) return json({ error: studentsError.message }, 400);

    let candidates = (students ?? []) as unknown as ReminderStudent[];

    candidates = candidates.filter((student) => {
      const org = Array.isArray(student.organizations) ? student.organizations[0] : student.organizations;
      return org?.is_active;
    });

    // For bulk/overdue runs, only nudge students without a recent submission
    // and who haven't been reminded in the last 24 hours.
    if (studentIds.length === 0) {
      const cutoff = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
      const { data: recentSubmissions } = await admin
        .from('student_submissions')
        .select('student_id')
        .gte('submitted_at', cutoff);
      const recentlySubmitted = new Set((recentSubmissions ?? []).map((row) => row.student_id));

      candidates = candidates.filter((student) => {
        if (recentlySubmitted.has(student.id)) return false;
        if (student.last_reminder_sent_at) {
          const last = new Date(student.last_reminder_sent_at).getTime();
          if (Date.now() - last < ONE_DAY_MS) return false;
        }
        return true;
      });
    }

    const origin = appOrigin(req, body?.origin);
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    const errors: string[] = [];
    let firstError: string | null = null;

    for (const student of candidates) {
      if (!student.email) {
        skipped++;
        continue;
      }
      const org = Array.isArray(student.organizations) ? student.organizations[0] : student.organizations;
      const link = `${origin}/submit/${student.submission_token}`;
      const result = await sendReminderEmail({
        to: student.email,
        studentName: `${student.first_name} ${student.last_name}`.trim(),
        orgName: org?.name ?? 'GeniusUp',
        link,
      });

      if (!result.ok) {
        failed++;
        if (result.error) {
          firstError = firstError ?? result.error;
          if (errors.length < 5) errors.push(`${student.email}: ${result.error}`);
        }
        continue;
      }

      sent++;
      const { error: updateError } = await admin
        .from('students')
        .update({ last_reminder_sent_at: new Date().toISOString() })
        .eq('id', student.id);
      if (updateError) console.error('Failed to update last_reminder_sent_at:', updateError.message);
    }

    return json({
      total: candidates.length,
      sent,
      failed,
      skipped,
      errors,
      provider_error: firstError,
    });
  } catch (err) {
    console.error('send-submission-reminders error:', err);
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
