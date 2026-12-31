import React, { useEffect, useState } from 'react';
import { Sidebar, type PageID } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AuthProvider, useAuth } from './services/authService';
import {
  clearGlobalState,
  initializeGlobalStateForUser,
} from './utils/globalState';
import { LoginPage } from './pages/LoginPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { StudentsPage } from './pages/StudentsPage';
import { CoordinatorsPage } from './pages/CoordinatorsPage';
import { ReportsPage } from './pages/ReportsPage';
import { BillingPage } from './pages/BillingPage';
import { OrganizationsPage } from './pages/OrganizationsPage';
import { SuperAdminsPage } from './pages/SuperAdminsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubmitPage } from './pages/SubmitPage';
import type { UserRole } from './types';

const SplashScreen: React.FC<{ logoUrl?: string | null; name?: string | null }> = ({
  logoUrl,
  name,
}) => (
  <div className="flex items-center justify-center min-h-screen bg-[#F9FAFB]">
    <div className="flex flex-col items-center space-y-4">
      <img
        src={logoUrl || '/logo.png'}
        alt={name || 'GeniusOS'}
        className="h-14 w-auto max-w-[220px] object-contain"
      />
      {name && logoUrl && (
        <p className="text-sm font-bold text-gray-500">{name}</p>
      )}
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <p className="text-gray-600 font-medium">Loading...</p>
    </div>
  </div>
);

const ALLOWED_PAGES: Record<UserRole, PageID[]> = {
  SUPER_ADMIN: ['dashboard', 'organizations', 'super-admins', 'billing', 'settings'],
  ORG_ADMIN: ['dashboard', 'students', 'coordinators', 'reports', 'settings'],
  COORDINATOR: ['dashboard', 'students', 'reports', 'settings'],
};

function getPublicSubmitToken(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/submit\/([^/]+)\/?$/);
  if (match) return decodeURIComponent(match[1]);
  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname.replace(/\/$/, '') === '/submit' && params.get('token')) {
    return params.get('token');
  }
  return null;
}

const AuthenticatedApp: React.FC = () => {
  const { loading, profile, organization, signOut } = useAuth();
  const [activePage, setActivePage] = useState<PageID>('dashboard');
  const [appReady, setAppReady] = useState(false);

  const profileId = profile?.id;
  const profileRole = profile?.role;
  const profileOrgId = profile?.organization_id;

  useEffect(() => {
    if (!profileId || !profileRole) return;
    initializeGlobalStateForUser({
      id: profileId,
      role: profileRole,
      organization_id: profileOrgId ?? null,
    } as Parameters<typeof initializeGlobalStateForUser>[0]);
    return () => clearGlobalState();
  }, [profileId, profileRole, profileOrgId]);

  useEffect(() => {
    setActivePage('dashboard');
  }, [profileId]);

  useEffect(() => {
    setAppReady(false);
    const timer = window.setTimeout(() => setAppReady(true), 1600);
    return () => window.clearTimeout(timer);
  }, [profileId]);

  if (loading) return <SplashScreen />;
  if (!profile) return <LoginPage />;
  if (profile.must_change_password) return <ChangePasswordPage />;
  if (!appReady) {
    const isOrgUser = profile.role === 'ORG_ADMIN' || profile.role === 'COORDINATOR';
    return (
      <SplashScreen
        logoUrl={isOrgUser ? organization?.logo_url : null}
        name={isOrgUser ? organization?.name : null}
      />
    );
  }

  const allowed = ALLOWED_PAGES[profile.role] ?? [];
  const page: PageID = allowed.includes(activePage) ? activePage : 'dashboard';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef4fb] via-[#F9FAFB] to-[#e6eff8] flex">
      <Sidebar
        activePage={page}
        onNavigate={setActivePage}
        onLogout={() => void signOut()}
        role={profile.role}
      />

      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header onNavigate={setActivePage} />

        <main className="flex-1 overflow-y-auto">
          {page === 'dashboard' && <DashboardPage onNavigate={setActivePage} />}
          {page === 'organizations' && profile.role === 'SUPER_ADMIN' && <OrganizationsPage />}
          {page === 'super-admins' && profile.role === 'SUPER_ADMIN' && <SuperAdminsPage />}
          {page === 'students' && profile.role !== 'SUPER_ADMIN' && <StudentsPage />}
          {page === 'coordinators' && profile.role === 'ORG_ADMIN' && <CoordinatorsPage />}
          {page === 'reports' && profile.role !== 'SUPER_ADMIN' && <ReportsPage />}
          {page === 'billing' && profile.role === 'SUPER_ADMIN' && <BillingPage />}
          {page === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
};

function App() {
  const submitToken = getPublicSubmitToken();
  if (submitToken) return <SubmitPage token={submitToken} />;

  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  );
}

export default App;
