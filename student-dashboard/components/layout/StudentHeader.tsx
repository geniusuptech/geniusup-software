import React from 'react';
import { Search, Bell, LogOut, User } from 'lucide-react';

interface StudentHeaderProps {
  studentName?: string;
  notifications?: number;
  onLogout?: () => void;
}

export const StudentHeader: React.FC<StudentHeaderProps> = ({ 
  studentName = "Student", 
  notifications = 0,
  onLogout 
}) => {
  return (
    <header className="bg-white border-b border-gray-200 h-14 sm:h-16 fixed top-0 right-0 left-64 z-20">
      <div className="flex items-center justify-between h-full px-4 sm:px-6">
        
        {/* Left side - empty for now to match design */}
        <div className="flex-1"></div>

        {/* Right Section */}
        <div className="flex items-center gap-2 sm:gap-4">
          
          {/* Notifications */}
          <button className="relative p-2 text-gray-600 hover:text-[#1E71B8] hover:bg-gray-50 rounded-lg transition-colors">
            <Bell size={18} className="sm:w-5 sm:h-5" />
            {notifications > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center">
                {notifications > 9 ? '9+' : notifications}
              </span>
            )}
          </button>

          {/* User Info */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-900">Log out</p>
            </div>
            
            <div className="text-right">
              <p className="text-xs sm:text-sm font-semibold text-gray-900">{studentName}</p>
            </div>

            {/* Logout */}
            <button 
              onClick={onLogout}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-gray-50 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={16} className="sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};