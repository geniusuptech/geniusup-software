import React from 'react';
import { Bell, ChevronDown, Circle } from 'lucide-react';
import { useAuth } from '../../services/authService';
import type { StaffMessage, UserRole } from '../../types';
import type { PageID } from './Sidebar';
import { getGlobalStaffMessages, subscribeToStaffMessages } from '../../utils/globalState';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORG_ADMIN: 'Org Admin',
  COORDINATOR: 'Coordinator',
};

export const Header: React.FC<{ onNavigate?: (page: PageID) => void }> = ({ onNavigate }) => {
  const { profile, organization } = useAuth();
  const [status, setStatus] = React.useState<'Available' | 'Busy' | 'Offline'>('Available');
  const [isStatusMenuOpen, setIsStatusMenuOpen] = React.useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const [staffMessages, setStaffMessages] = React.useState<StaffMessage[]>(getGlobalStaffMessages());

  React.useEffect(() => subscribeToStaffMessages(setStaffMessages), []);

  const fullName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : 'User';
  const roleLabel = profile ? ROLE_LABELS[profile.role] : '';
  const canMessage = profile?.role === 'ORG_ADMIN' || profile?.role === 'COORDINATOR';
  const unreadStaffMessages = staffMessages.filter(
    (m) => m.recipient_id === profile?.id && !m.read_at && !m.deleted_at,
  );
  const recentUnreadMessages = unreadStaffMessages
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const getStatusColor = (s: string) => {
    if (s === 'Available') return 'text-green-500 bg-green-50';
    if (s === 'Busy') return 'text-orange-500 bg-orange-50';
    return 'text-gray-500 bg-gray-50';
  };

  const handleUpdateStatus = (newStatus: 'Available' | 'Busy' | 'Offline') => {
    setStatus(newStatus);
    setIsStatusMenuOpen(false);
  };

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-200/70 flex items-center justify-between px-8 sticky top-0 z-10 gap-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex items-center gap-3 min-w-0">
        {organization ? (
          <>
            {organization.logo_url ? (
              <img
                src={organization.logo_url}
                alt={organization.name}
                className="h-9 w-auto max-w-[140px] object-contain rounded-xl border border-gray-100 bg-white px-1.5 py-1"
              />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">
                {organization.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="leading-none min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate">{organization.name}</p>
              <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-widest">
                Organization
              </p>
            </div>
          </>
        ) : (
          <p className="text-sm font-bold text-gray-900">GeniusOS Platform</p>
        )}
      </div>

      <div className="flex items-center gap-4">
        {canMessage && unreadStaffMessages.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen((open) => !open)}
              className="relative p-2 rounded-full text-gray-500 hover:bg-gray-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadStaffMessages.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                  {unreadStaffMessages.length > 99 ? '99+' : unreadStaffMessages.length}
                </span>
              )}
            </button>
            {isNotificationsOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                  <p className="text-sm font-black text-gray-900">Notifications</p>
                  <button onClick={() => { setIsNotificationsOpen(false); onNavigate?.('messages'); }} className="text-xs font-black text-blue-600">Open notes</button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {recentUnreadMessages.length === 0 ? (
                    <p className="p-4 text-sm text-gray-400">No unread notes.</p>
                  ) : recentUnreadMessages.map((message) => (
                    <button
                      key={message.id}
                      onClick={() => { setIsNotificationsOpen(false); onNavigate?.('messages'); }}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0"
                    >
                      <p className="text-xs font-black text-gray-900">New note</p>
                      <p className="text-xs text-gray-600 line-clamp-2 mt-1">{message.body}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{new Date(message.created_at).toLocaleString()}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="relative">
          <button
            onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase border border-transparent hover:border-gray-200 transition-all ${getStatusColor(status)}`}
          >
            <Circle
              className={`w-2 h-2 fill-current ${
                status === 'Available'
                  ? 'text-green-500'
                  : status === 'Busy'
                    ? 'text-orange-500'
                    : 'text-gray-300'
              }`}
            />
            {status}
            <ChevronDown
              className={`w-3 h-3 transition-transform ${isStatusMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {isStatusMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
              {(['Available', 'Busy', 'Offline'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => handleUpdateStatus(s)}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                >
                  <Circle
                    className={`w-2 h-2 fill-current ${
                      s === 'Available'
                        ? 'text-green-500'
                        : s === 'Busy'
                          ? 'text-orange-500'
                          : 'text-gray-300'
                    }`}
                  />
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-gray-100" />

        <div className="flex items-center gap-3">
          <div className="text-right leading-none hidden sm:block">
            <p className="text-sm font-bold text-gray-900">{fullName}</p>
            <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-widest">
              {roleLabel}
            </p>
          </div>
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=1E71B8&color=fff`}
            alt={fullName}
            className="h-9 w-9 rounded-xl object-cover border border-gray-200 shadow-sm"
          />
        </div>
      </div>
    </header>
  );
};
