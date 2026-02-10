import React, { useEffect, useState } from 'react';
import { LogOut, Circle } from 'lucide-react';
import { NotificationPanel } from '../../../components/common/NotificationPanel';
import {
  getGlobalCoordinatorStatus,
  subscribeToCoordinatorStatus
} from '../../../utils/globalState';

interface StudentHeaderProps {
  studentName?: string;
  currentUserId?: string;
  onLogout?: () => void;
  onNavigate?: (link: string) => void;
}

export const StudentHeader: React.FC<StudentHeaderProps> = ({
  studentName = "Student",
  currentUserId,
  onLogout,
  onNavigate
}) => {
  const [coordStatus, setCoordStatus] = useState(getGlobalCoordinatorStatus().status);

  useEffect(() => {
    const unsubscribe = subscribeToCoordinatorStatus((s) => setCoordStatus(s.status));
    return () => unsubscribe();
  }, []);

  const getStatusColor = (s: string) => {
    if (s === 'Available') return 'text-green-500 bg-green-50';
    if (s === 'Busy') return 'text-orange-500 bg-orange-50';
    return 'text-gray-400 bg-gray-50';
  };

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 h-16 fixed top-0 right-0 left-64 z-20">
      <div className="flex items-center justify-between h-full px-8">

        {/* Left side: Coordinator Status Indicator */}
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-transparent shadow-sm transition-all ${getStatusColor(coordStatus)}`}>
            <div className="relative">
              <Circle className={`w-2 h-2 fill-current ${coordStatus === 'Available' ? 'text-green-500' : coordStatus === 'Busy' ? 'text-orange-500' : 'text-gray-300'}`} />
              {coordStatus === 'Available' && (
                <span className="absolute inset-0 animate-ping rounded-full bg-green-400 opacity-75"></span>
              )}
            </div>
            <span className="text-[10px] font-black tracking-widest uppercase">Coordinator: {coordStatus}</span>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">

          {/* Notifications */}
          <NotificationPanel role="student" currentUserId={currentUserId} onNavigate={onNavigate} />

          <div className="h-8 w-px bg-gray-100" />

          {/* User Info */}
          <div className="flex items-center gap-4 group">
            <div className="text-right leading-none sm:block">
              <p className="text-sm font-bold text-gray-900 group-hover:text-[#1E71B8] transition-colors">{studentName}</p>
              <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">Student</p>
            </div>

            <button
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all active:scale-95"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};