import React from 'react';
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  GraduationCap,
  Building2,
  BarChart3,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import type { StaffMessage, UserRole } from '../../types';
import { useAuth } from '../../services/authService';
import { getGlobalStaffMessages, subscribeToStaffMessages } from '../../utils/globalState';

export type PageID = 'dashboard' | 'organizations' | 'super-admins' | 'students' | 'coordinators' | 'reports' | 'billing' | 'settings' | 'messages';

interface NavItem {
  label: string;
  icon: React.ElementType;
  id: PageID;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { label: 'Organizations', icon: Building2, id: 'organizations' },
    { label: 'Super Admins', icon: ShieldCheck, id: 'super-admins' },
    { label: 'Billing', icon: Receipt, id: 'billing' },
    { label: 'Settings', icon: Settings, id: 'settings' },
  ],
  ORG_ADMIN: [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { label: 'Students', icon: Users, id: 'students' },
    { label: 'Coordinators', icon: GraduationCap, id: 'coordinators' },
    { label: 'Reports', icon: BarChart3, id: 'reports' },
    { label: 'Settings', icon: Settings, id: 'settings' },
  ],
  COORDINATOR: [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { label: 'My Students', icon: Users, id: 'students' },
    { label: 'Reports', icon: BarChart3, id: 'reports' },
    { label: 'Settings', icon: Settings, id: 'settings' },
  ],
};

interface SidebarProps {
  activePage: PageID;
  onNavigate: (page: PageID) => void;
  onLogout?: () => void;
  role: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  onLogout,
  role,
}) => {
  const navItems = NAV_BY_ROLE[role] ?? NAV_BY_ROLE.COORDINATOR;
  const { organization, profile } = useAuth();
  const [staffMessages, setStaffMessages] = React.useState<StaffMessage[]>(getGlobalStaffMessages());

  React.useEffect(() => subscribeToStaffMessages(setStaffMessages), []);
  const unreadMessages = React.useMemo(
    () => staffMessages.filter((m) => m.recipient_id === profile?.id && !m.read_at && !m.deleted_at).length,
    [profile?.id, staffMessages],
  );

  return (
    <div className="w-64 h-screen fixed left-0 top-0 flex flex-col z-10 bg-gradient-to-b from-[#0b2f57] via-[#12507f] to-[#1E71B8] text-white overflow-hidden">
      {/* Platform brand */}
      <div className="p-5 pb-4">
        <div className="bg-white rounded-2xl px-4 py-3 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] flex items-center justify-center">
          <img
            src="/logo.png"
            alt="GeniusOS"
            className="h-9 w-auto max-w-full object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <div className="hidden text-gray-900 font-black text-xl tracking-tighter">
            GENIUS<span className="font-light">UP</span>
          </div>
        </div>
        <p className="text-center text-[10px] font-semibold text-white/50 mt-2 tracking-wide">
          Student wellness &amp; performance
        </p>
      </div>

      {/* Organization identity */}
      {organization && (
        <div className="px-5 pb-4">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">
            Organization
          </p>
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3 flex items-center gap-3">
            {organization.logo_url ? (
              <img
                src={organization.logo_url}
                alt={organization.name}
                className="h-10 w-auto max-w-[90px] object-contain rounded-lg bg-white/90 px-1.5 py-1 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm shrink-0">
                {organization.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="leading-tight min-w-0">
              <p className="text-sm font-bold truncate">{organization.name}</p>
              <p className="text-[10px] text-white/50 font-medium truncate">
                {organization.slug}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = item.id === activePage;

          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                isActive
                  ? 'bg-white text-[#12507f] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)]'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon
                size={19}
                className={isActive ? 'text-[#12507f]' : 'text-white/50'}
              />
              <span>{item.label}</span>
              {item.id === 'messages' && unreadMessages > 0 && (
                <span className="ml-auto min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center">
                  {unreadMessages > 99 ? '99+' : unreadMessages}
                </span>
              )}
              {isActive && item.id !== 'messages' && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#1E71B8]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User + sign out */}
      <div className="p-4 border-t border-white/10">
        {profile && (
          <div className="mb-3 px-2">
            <p className="text-xs font-bold truncate">
              {profile.first_name} {profile.last_name}
            </p>
            <p className="text-[10px] text-white/50 truncate">{profile.email}</p>
          </div>
        )}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-bold text-white/70 hover:bg-white/10 hover:text-white rounded-xl transition-all"
        >
          <LogOut size={19} />
          <span>Sign Out</span>
        </button>
        <p className="text-center text-[9px] text-white/30 mt-3 tracking-wide">
          Powered by GeniusOS Platform
        </p>
      </div>
    </div>
  );
};
