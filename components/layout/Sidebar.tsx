import React from 'react';
import {
  LayoutDashboard,
  Users,
  Headphones,
  GraduationCap,
  FileBarChart,
  Settings,
  MessageSquare, // Added MessageSquare
  LogOut
} from 'lucide-react';

// 1. Unified Page Type to match App.tsx
type PageID = 'dashboard' | 'students' | 'tutors' | 'support' | 'reports' | 'settings' | 'login' | 'messages' | 'financials'; // Added 'messages' and 'financials'

interface SidebarProps {
  activePage: PageID;
  onNavigate: (page: PageID) => void;
  navigateToMessages: (recipientId: string, recipientType: 'student' | 'partner') => void;
  onLogout?: () => void;
  badges?: Record<string, number>; // Added badges prop
}

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate, navigateToMessages, onLogout, badges = {} }) => {
  // 2. Define all navigation items
  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { label: 'Students', icon: Users, id: 'students' },
    { label: 'Support Requests', icon: Headphones, id: 'support' },
    { label: 'Tutors & Wellness', icon: GraduationCap, id: 'tutors' },
    { label: 'Reports', icon: FileBarChart, id: 'reports' },
    { label: 'Messages', icon: MessageSquare, id: 'messages' }, // New navigation item
    { label: 'Financials', icon: LayoutDashboard, id: 'financials' }, // New Financials item (using LayoutDashboard or similar icon)
    { label: 'Settings', icon: Settings, id: 'settings' }, // Now enabled!
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-0 flex flex-col z-10">
      <div className="p-6">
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
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = item.id === activePage;

          // AMENDED: Removed the 'settings' restriction so all items are now clickable
          const isClickable = true;

          return (
            <button
              key={item.label}
              onClick={() => {
                if (isClickable) {
                  onNavigate(item.id as PageID);
                }
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                } ${!isClickable ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <item.icon
                size={20}
                className={isActive ? 'text-blue-600' : 'text-gray-400'}
              />
              <span className={isActive ? 'font-bold' : ''}>{item.label}</span>
              {(badges[item.id] ?? 0) > 0 && (
                <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {badges[item.id]}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sign Out Button at bottom */}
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
