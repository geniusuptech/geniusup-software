import React from 'react';
import { Bell, ChevronDown } from 'lucide-react';

export const Header: React.FC<{ onNavigateToLogin?: () => void }> = ({ onNavigateToLogin }) => {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-end px-8 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <button className="text-gray-400 hover:text-gray-600 relative">
          <Bell size={20} />
          <span className="absolute top-0 right-0 block h-2 w-2 rounded-full ring-2 ring-white bg-red-500 transform translate-x-1/4 -translate-y-1/4"></span>
        </button>
        
        <div className="h-6 w-px bg-gray-200 mx-2"></div>
        <button
          onClick={onNavigateToLogin}
          className="text-sm font-semibold text-gray-600 hover:text-blue-600 px-3 py-1.5 border border-gray-200 rounded-lg hover:border-blue-300"
        >
          Log out
        </button>
        
        <div className="flex items-center gap-3 cursor-pointer">
          <img 
            src="https://ui-avatars.com/api/?name=Giovanni+Nanuseb&background=random" 
            alt="Giovanni Nanuseb" 
            className="h-8 w-8 rounded-full object-cover border border-gray-200"
          />
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium text-gray-700">Giovanni Nanuseb</span>
            <ChevronDown size={16} className="text-gray-400" />
          </div>
        </div>
      </div>
    </header>
  );
};