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

interface CallerProfile {
  id: string;
  organization_id: string | null;
  role: 'SUPER_ADMIN' | 'ORG_ADMIN' | 'COORDINATOR';
  status: string;
}

interface Caller {
  user: { id: string };
  profile: CallerProfile;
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

  return { caller: { user: userData.user, profile: profile as CallerProfile } };
}

function appOrigin(req: Request, fallback?: string): string {
  const configured = Deno.env.get('APP_URL');
  const origin = configured || fallback || new URL(req.url).origin;
  return origin.replace(/\/$/, '');
}

interface ReminderStudent {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  email: string;
  submission_token: string;
  last_reminder_sent_at: string | null;
  pending_reminder_count: number;
  organizations:
    | {
        name: string;
        logo_url: string | null;
        is_active: boolean;
        auto_reminders_enabled?: boolean;
        auto_reminders_day?: number | null;
        auto_reminders_last_sent_at?: string | null;
      }
    | {
        name: string;
        logo_url: string | null;
        is_active: boolean;
        auto_reminders_enabled?: boolean;
        auto_reminders_day?: number | null;
        auto_reminders_last_sent_at?: string | null;
      }[]
    | null;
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

function buildFromAddress(orgName: string): string {
  const configured = Deno.env.get('REMINDER_FROM_EMAIL') ?? 'GeniusUp <onboarding@resend.dev>';
  const address = extractFromAddress(configured);
  if (address.toLowerCase() === 'onboarding@resend.dev') return configured;
  const displayName = sanitizeFromName(orgName) || 'GeniusUp';
  return `${displayName} via GeniusUp <${address}>`;
}

function renderReminderEmail(params: {
  studentName: string;
  orgName: string;
  orgLogoUrl: string | null;
  origin: string;
  link: string;
}): { subject: string; html: string; text: string } {
  const { studentName, orgName, orgLogoUrl, origin, link } = params;
  const safeName = escapeHtml(studentName);
  const firstName = escapeHtml(studentName.trim().split(/\s+/)[0] || studentName);
  const safeOrg = escapeHtml(orgName);
  const safeLink = escapeHtml(link);
  const logoUrl = escapeHtml(orgLogoUrl || `${origin}/logo.png`);
  const geniusUpLogoUrl = escapeHtml(`${origin}/logo.png`);
  const subject = `${orgName} — please submit your update`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:32px 12px;background:#F3F6FB;font-family:Inter,Arial,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border:1px solid #E6ECF5;border-radius:24px;overflow:hidden;box-shadow:0 18px 50px rgba(15,23,42,0.10);">
          <div style="background:linear-gradient(135deg,#1E71B8 0%,#155c95 100%);padding:28px 32px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td width="72" valign="middle">
                  <img src="${logoUrl}" alt="${safeOrg}" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:contain;background:#ffffff;border-radius:16px;padding:8px;" />
                </td>
                <td valign="middle" style="padding-left:16px;color:#ffffff;">
                  <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;opacity:0.82;font-weight:700;">Student Wellness Update</div>
                  <div style="font-size:22px;line-height:1.15;font-weight:800;">${safeOrg}</div>
                </td>
              </tr>
            </table>
          </div>

          <div style="padding:34px 32px 30px;">
            <h1 style="margin:0 0 14px;font-size:28px;line-height:1.2;color:#0F172A;">Hi ${firstName},</h1>
            <p style="margin:0 0 18px;font-size:16px;line-height:1.7;color:#334155;">
              ${safeOrg} has invited you to submit your latest marks and wellness update. It only takes a minute and no password or login is needed.
            </p>

            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px;">
              <tr>
                <td style="border-radius:999px;background:#1E71B8;">
                  <a href="${safeLink}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Submit your update</a>
                </td>
              </tr>
            </table>

            <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748B;">Button not working? Copy this private link into your browser:</p>
            <div style="margin:0 0 22px;padding:13px 15px;background:#F8FAFC;border:1px solid #E6ECF5;border-radius:14px;word-break:break-all;font-size:12px;line-height:1.6;color:#475569;">${safeLink}</div>

            <p style="margin:0;font-size:13px;line-height:1.7;color:#94A3B8;">Please do not forward this link — it is private to ${safeName}.</p>
          </div>

          <div style="padding:20px 32px;border-top:1px solid #EEF2F7;background:#FBFCFE;">
            <table role="presentation" cellspacing="0" cellpadding="0">
              <tr>
                <td valign="middle" style="padding-right:10px;">
                  <img src="${geniusUpLogoUrl}" alt="GeniusUp" width="22" height="22" style="display:block;width:22px;height:22px;object-fit:contain;" />
                </td>
                <td valign="middle" style="font-size:12px;color:#64748B;">Powered by <strong style="color:#1E71B8;">GeniusUp</strong></td>
              </tr>
            </table>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `Hi ${studentName},\n\n${orgName} has invited you to submit your latest marks and wellness update.\n\nSubmit your update: ${link}\n\nNo password or login is needed. Please do not forward this private link.\n\nPowered by GeniusUp`;

  return { subject, html, text };
}

async function sendReminderEmail(params: {
  to: string;
  studentName: string;
  orgName: string;
  orgLogoUrl: string | null;
  origin: string;
  link: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return { ok: false, error: 'RESEND_API_KEY is not configured' };

  const from = buildFromAddress(params.orgName);
  const { subject, html, text } = renderReminderEmail(params);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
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
        'id, organization_id, first_name, last_name, email, submission_token, last_reminder_sent_at, pending_reminder_count, organizations(name, logo_url, is_active, auto_reminders_enabled, auto_reminders_day, auto_reminders_last_sent_at)',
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

    const scheduledRun = isCron && studentIds.length === 0;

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

      if (scheduledRun) {
        const now = new Date();
        const today = now.getUTCDate();
        const monthKey = `${now.getUTCFullYear()}-${now.getUTCMonth()}`;
        const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
        candidates = candidates.filter((student) => {
          const org = Array.isArray(student.organizations) ? student.organizations[0] : student.organizations;
          if (!org?.auto_reminders_enabled) return false;
          const configuredDay = Math.min(Math.max(Number(org.auto_reminders_day ?? 1), 1), 28);
          const dueDay = Math.min(configuredDay, daysInMonth);
          if (today < dueDay) return false;
          if (org.auto_reminders_last_sent_at) {
            const lastSent = new Date(org.auto_reminders_last_sent_at);
            if (`${lastSent.getUTCFullYear()}-${lastSent.getUTCMonth()}` === monthKey) return false;
          }
          return true;
        });
      }
    }

    const origin = appOrigin(req, body?.origin);
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    const errors: string[] = [];
    let firstError: string | null = null;
    const sentOrganizationIds = new Set<string>();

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
        orgLogoUrl: org?.logo_url ?? null,
        origin,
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
      sentOrganizationIds.add(student.organization_id);
      const sentAt = new Date().toISOString();
      const { error: updateError } = await admin
        .from('students')
        .update({
          last_reminder_sent_at: sentAt,
          pending_reminder_count: (student.pending_reminder_count ?? 0) + 1,
        })
        .eq('id', student.id);
      if (updateError) console.error('Failed to update reminder tracking:', updateError.message);
    }

    if (scheduledRun && sentOrganizationIds.size > 0) {
      const { error: orgUpdateError } = await admin
        .from('organizations')
        .update({ auto_reminders_last_sent_at: new Date().toISOString() })
        .in('id', Array.from(sentOrganizationIds));
      if (orgUpdateError) console.error('Failed to update auto reminder schedule:', orgUpdateError.message);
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
