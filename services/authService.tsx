import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import type { Organization, Profile } from '../types';

export interface OrgBranding {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
}

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  organization: Organization | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<{ error?: string }>;
  updateProfile: (firstName: string, lastName: string) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LAST_ORG_KEY = 'geniusup_last_org';

export async function resolveLoginBranding(): Promise<OrgBranding | null> {
  let slug: string | null = null;
  try {
    const params = new URLSearchParams(window.location.search);
    slug = params.get('org') || localStorage.getItem(LAST_ORG_KEY);
  } catch {
    slug = null;
  }
  if (!slug) return null;

  const { data, error } = await supabase.rpc('get_org_branding', { p_slug: slug });
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as OrgBranding) ?? null;
}

export async function requestPasswordReset(email: string): Promise<{ error?: string }> {
  if (!isSupabaseConfigured) {
    return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.' };
  }
  const { data, error } = await supabase.functions.invoke('request-password-reset', {
    body: { email: email.trim().toLowerCase(), origin: window.location.origin },
  });
  if (error) {
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const parsed = await ctx.json();
        if (parsed?.error) return { error: String(parsed.error) };
      }
    } catch {
      // ignore
    }
    return { error: error.message };
  }
  if (data?.error) return { error: String(data.error) };
  return {};
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    if (!isSupabaseConfigured) {
      setSessionLoading(false);
      setProfileLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!mountedRef.current) return;
      setSession(data.session);
      setSessionLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.access_token) {
        try {
          supabase.realtime.setAuth(nextSession.access_token);
        } catch (err) {
          console.warn('Failed to set realtime auth token', err);
        }
      }
      setSession(nextSession);
      setSessionLoading(false);
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profileRow) {
      setProfile(null);
      setOrganization(null);
      return null;
    }

    const typedProfile = profileRow as Profile;
    if (typedProfile.status !== 'ACTIVE') {
      await supabase.auth.signOut();
      setProfile(null);
      setOrganization(null);
      return null;
    }

    let org: Organization | null = null;
    if (typedProfile.organization_id) {
      const { data: orgRow } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', typedProfile.organization_id)
        .maybeSingle();
      org = (orgRow as Organization | null) ?? null;
      if (org?.slug) {
        try {
          localStorage.setItem(LAST_ORG_KEY, org.slug);
        } catch {
          // storage unavailable
        }
      }
    }

    setProfile(typedProfile);
    setOrganization(org);
    return typedProfile;
  }, []);

  useEffect(() => {
    if (sessionLoading) return;

    const userId = session?.user?.id;
    if (!userId) {
      setProfile(null);
      setOrganization(null);
      setProfileLoading(false);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    (async () => {
      await loadProfile(userId);
      if (!cancelled) setProfileLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, sessionLoading, loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) await loadProfile(session.user.id);
  }, [session?.user?.id, loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      if (!isSupabaseConfigured) {
        return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.' };
      }
      if (!email.trim() || !password) return { error: 'Email and password are required.' };

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) return { error: error.message };

      const userId = data.user?.id;
      if (!userId) return { error: 'Sign in failed. Please try again.' };

      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!profileRow) {
        await supabase.auth.signOut();
        return { error: 'No profile is linked to this account. Contact your administrator.' };
      }
      if ((profileRow as Profile).status !== 'ACTIVE') {
        await supabase.auth.signOut();
        return { error: 'Your account has been disabled. Contact your administrator.' };
      }
      return {};
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setOrganization(null);
  }, []);

  const changePassword = useCallback(
    async (newPassword: string): Promise<{ error?: string }> => {
      if (newPassword.length < 8) return { error: 'Password must be at least 8 characters.' };
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };

      const { error: rpcError } = await supabase.rpc('complete_password_change');
      if (rpcError) return { error: rpcError.message };

      await refreshProfile();
      return {};
    },
    [refreshProfile],
  );

  const updateProfile = useCallback(
    async (firstName: string, lastName: string): Promise<{ error?: string }> => {
      const { error } = await supabase.rpc('update_my_profile', {
        p_first_name: firstName,
        p_last_name: lastName,
      });
      if (error) return { error: error.message };
      await refreshProfile();
      return {};
    },
    [refreshProfile],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      loading: sessionLoading || profileLoading,
      session,
      profile,
      organization,
      signIn,
      signOut,
      changePassword,
      updateProfile,
      refreshProfile,
    }),
    [
      sessionLoading,
      profileLoading,
      session,
      profile,
      organization,
      signIn,
      signOut,
      changePassword,
      updateProfile,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
