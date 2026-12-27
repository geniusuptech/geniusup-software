// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export type AdminClient = ReturnType<typeof createAdminClient>;

export function createAdminClient() {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
    Deno.env.get('SUPABASE_SECRET_KEY') ??
    '';
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function getBearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export interface Caller {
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

export async function getCaller(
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

export function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let out = '';
  for (const b of bytes) out += chars[b % chars.length];
  return `Gu-${out}!7`;
}

export function appOrigin(req: Request, fallback?: string): string {
  const configured = Deno.env.get('APP_URL');
  const origin = configured || fallback || new URL(req.url).origin;
  return origin.replace(/\/$/, '');
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
