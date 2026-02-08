import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
  animate?: boolean; // Re-add animate prop
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, color, animate }) => {
  const colorStyles = {
    blue: 'text-blue-600 bg-blue-50',
    green: 'text-green-600 bg-green-50',
    purple: 'text-purple-600 bg-purple-50',
    orange: 'text-orange-600 bg-orange-50',
    red: 'text-red-600 bg-red-50',
  };

  return (
    <div className={`bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between ${animate ? 'animate-pulse' : ''}`}>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</p>
        <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${colorStyles[color]}`}>
        <Icon size={20} />
      </div>
    </div>
  );
};