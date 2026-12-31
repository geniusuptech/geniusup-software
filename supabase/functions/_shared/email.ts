// @ts-nocheck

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

export async function sendAccountEmail(params: {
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
  const safeName = escapeHtml(params.name);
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
  const subject =
    kind === 'reset'
      ? `${orgName} — your password reset`
      : `${orgName} — your account credentials`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:32px 12px;background:#F3F6FB;font-family:Inter,Arial,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border:1px solid #E6ECF5;border-radius:24px;overflow:hidden;box-shadow:0 18px 50px rgba(15,23,42,0.10);">
          <div style="background:linear-gradient(135deg,#1E71B8 0%,#155c95 100%);padding:28px 32px;">
            <table role="presentation" cellspacing="0" cellpadding="0">
              <tr>
                <td valign="middle">
                  <img src="${logoUrl}" alt="${safeOrg}" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:contain;background:#ffffff;border-radius:16px;padding:8px;" />
                </td>
                <td valign="middle" style="padding-left:16px;color:#ffffff;">
                  <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;opacity:0.82;font-weight:700;">${kind === 'reset' ? 'Password Reset' : 'Account Credentials'}</div>
                  <div style="font-size:22px;line-height:1.15;font-weight:800;">${safeOrg}</div>
                </td>
              </tr>
            </table>
          </div>
          <div style="padding:34px 32px 30px;">
            <h1 style="margin:0 0 14px;font-size:28px;line-height:1.2;color:#0F172A;">Hi ${firstName},</h1>
            <p style="margin:0 0 22px;font-size:16px;line-height:1.7;color:#334155;">
              ${kind === 'reset' ? 'We received a request to reset your password.' : 'Your account has been created.'} Use the temporary password below to sign in, then change it immediately.
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
              <tr>
                <td style="padding:16px;background:#F8FAFC;border:1px solid #E6ECF5;border-radius:16px;">
                  <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;font-weight:800;">Email</p>
                  <p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#0F172A;">${safeEmail}</p>
                  <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;font-weight:800;">Temporary password</p>
                  <p style="margin:0 0 14px;font-size:15px;font-family:Consolas,monospace;font-weight:800;color:#0F172A;word-break:break-all;">${safePassword}</p>
                  <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 0;"><tr><td style="border-radius:999px;background:#1E71B8;"><a href="${safeLogin}" style="display:inline-block;padding:12px 22px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Sign in to GeniusOS</a></td></tr></table>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:13px;line-height:1.7;color:#94A3B8;">If you did not request this, please contact your administrator.</p>
          </div>
          <div style="padding:20px 32px;border-top:1px solid #EEF2F7;background:#FBFCFE;">
            <table role="presentation" cellspacing="0" cellpadding="0">
              <tr>
                <td valign="middle" style="padding-right:10px;">
                  <img src="${platformLogoUrl}" alt="GeniusOS" width="22" height="22" style="display:block;width:22px;height:22px;object-fit:contain;" />
                </td>
                <td valign="middle" style="font-size:12px;color:#64748B;">Powered by <strong style="color:#1E71B8;">GeniusOS</strong></td>
              </tr>
            </table>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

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
