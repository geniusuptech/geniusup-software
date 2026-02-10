import React from 'react';
import { ChevronDown, Circle } from 'lucide-react';
import { NotificationPanel } from '../common/NotificationPanel';
import {
  getGlobalCoordinatorStatus,
  updateGlobalCoordinatorStatus,
  subscribeToCoordinatorStatus
} from '../../utils/globalState';
import { Status } from '../../types';

export const Header: React.FC<{
  onNavigateToLogin?: () => void;
  broadcast?: (type: string, data: any) => void;
}> = ({ onNavigateToLogin, broadcast }) => {
  const [status, setStatus] = React.useState(getGlobalCoordinatorStatus().status);
  const [isStatusMenuOpen, setIsStatusMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = subscribeToCoordinatorStatus((s) => setStatus(s.status));
    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = (newStatus: Status) => {
    updateGlobalCoordinatorStatus({ status: newStatus });
    if (broadcast) {
      broadcast('COORDINATOR_STATUS', { status: newStatus });
    }
    setIsStatusMenuOpen(false);
  };

  const getStatusColor = (s: string) => {
    if (s === 'Available') return 'text-green-500 bg-green-50';
    if (s === 'Busy') return 'text-orange-500 bg-orange-50';
    return 'text-gray-500 bg-gray-50';
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-end px-8 sticky top-0 z-10 gap-6">
      <div className="flex items-center gap-4">
        <NotificationPanel role="coordinator" currentUserId="admin-1" />

        <div className="relative">
          <button
            onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase border border-transparent hover:border-gray-200 transition-all ${getStatusColor(status)}`}
          >
            <Circle className={`w-2 h-2 fill-current ${status === 'Available' ? 'text-green-500' : status === 'Busy' ? 'text-orange-500' : 'text-gray-300'}`} />
            {status}
            <ChevronDown className={`w-3 h-3 transition-transform ${isStatusMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isStatusMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
              {['Available', 'Busy', 'Offline'].map((s) => (
                <button
                  key={s}
                  onClick={() => handleUpdateStatus(s as Status)}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                >
                  <Circle className={`w-2 h-2 fill-current ${s === 'Available' ? 'text-green-500' : s === 'Busy' ? 'text-orange-500' : 'text-gray-300'}`} />
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="h-8 w-px bg-gray-100" />

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={onNavigateToLogin}>
          <div className="text-right leading-none hidden sm:block">
            <p className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">Giovanni Nanuseb</p>
            <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-widest">Coordinator</p>
          </div>
          <img
            src="https://ui-avatars.com/api/?name=Giovanni+Nanuseb&background=random"
            alt="Giovanni Nanuseb"
            className="h-9 w-9 rounded-xl object-cover border border-gray-200 shadow-sm"
          />
        </div>
      </div>
    </header>
  );
};