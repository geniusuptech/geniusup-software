import React from 'react';
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  GraduationCap,
  Building2,
  BarChart3,
} from 'lucide-react';
import type { UserRole } from '../../types';
import { useAuth } from '../../services/authService';

export type PageID = 'dashboard' | 'organizations' | 'students' | 'coordinators' | 'reports' | 'settings';

interface NavItem {
  label: string;
  icon: React.ElementType;
  id: PageID;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { label: 'Organizations', icon: Building2, id: 'organizations' },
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
  const { organization } = useAuth();

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-0 flex flex-col z-10">
      <div className="p-6 pb-4">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="GeniusUp"
            className="h-10 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <div className="hidden bg-gray-900 text-white font-black text-xl px-2 py-1 rounded-sm tracking-tighter">
            GENIUS<span className="font-light">UP</span>
          </div>
        </div>
        {organization && (
          <div className="mt-4 flex items-center gap-3 pl-1">
            {organization.logo_url ? (
              <img
                src={organization.logo_url}
                alt={organization.name}
                className="h-9 w-9 rounded-xl object-contain border border-gray-100 bg-white shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-[#EAF3FB] text-[#1E71B8] flex items-center justify-center font-black text-xs shrink-0">
                {organization.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="leading-tight min-w-0">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Organization
              </p>
              <p className="text-sm font-bold text-gray-800 truncate">{organization.name}</p>
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = item.id === activePage;

          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon
                size={20}
                className={isActive ? 'text-blue-600' : 'text-gray-400'}
              />
              <span className={isActive ? 'font-bold' : ''}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-black text-red-400 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all uppercase tracking-widest"
        >
          <LogOut size={20} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};
