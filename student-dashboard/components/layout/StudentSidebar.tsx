import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Award,
  Calendar,
  MessageCircle,
  User,
  Bell,
  Settings,
  MessageSquare
} from 'lucide-react';

// Student-specific page types
type StudentPageID = 'dashboard' | 'courses' | 'assignments' | 'grades' | 'schedule' | 'messages' | 'profile' | 'notifications' | 'settings';

interface StudentSidebarProps {
  activePage: StudentPageID;
  onNavigate: (page: StudentPageID) => void;
  studentName?: string;
  badges?: Record<string, number>;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({ activePage, onNavigate, studentName = "Student", badges = {} }) => {
  // Define student navigation items
  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' as StudentPageID },
    { label: 'My Results', icon: Award, id: 'grades' as StudentPageID },
    { label: 'Messages', icon: MessageSquare, id: 'messages' as StudentPageID },
    { label: 'My Support', icon: MessageCircle, id: 'support' as StudentPageID },
    { label: 'Settings', icon: Settings, id: 'settings' as StudentPageID },
  ];

  const bottomNavItems = [
    { label: 'Profile', icon: User, id: 'profile' as StudentPageID },
    { label: 'Settings', icon: Settings, id: 'settings' as StudentPageID },
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-0 flex flex-col z-10 lg:translate-x-0 transform transition-transform duration-200 ease-in-out">
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="GeniusUp"
            className="h-6 sm:h-8 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <div className="hidden bg-[#1E71B8] text-white font-black text-sm sm:text-lg px-2 py-1 rounded-sm tracking-tighter">
            GENIUS<span className="font-light">UP</span>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Student Portal</p>
          <p className="text-sm font-semibold text-gray-900 truncate">{studentName}</p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-2">
        {navItems.map((item) => {
          const isActive = item.id === activePage;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${isActive
                ? 'bg-blue-50 text-[#1E71B8]'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <item.icon
                size={20}
                className={isActive ? 'text-[#1E71B8]' : 'text-gray-400'}
              />
              <span className={isActive ? 'font-semibold' : ''}>{item.label}</span>
              {badges[item.id] > 0 && (
                <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {badges[item.id]}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Remove Bottom Navigation section completely */}
    </div>
  );
};