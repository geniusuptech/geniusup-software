import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
  animate?: boolean;
  onClick?: () => void;
  hint?: string;
}

const COLOR_STYLES: Record<
  StatCardProps['color'],
  { chip: string; icon: string; glow: string }
> = {
  blue: {
    chip: 'bg-gradient-to-br from-blue-500 to-blue-700',
    icon: 'text-white',
    glow: 'group-hover:shadow-blue-100',
  },
  green: {
    chip: 'bg-gradient-to-br from-emerald-500 to-green-700',
    icon: 'text-white',
    glow: 'group-hover:shadow-emerald-100',
  },
  purple: {
    chip: 'bg-gradient-to-br from-violet-500 to-purple-700',
    icon: 'text-white',
    glow: 'group-hover:shadow-violet-100',
  },
  orange: {
    chip: 'bg-gradient-to-br from-amber-500 to-orange-600',
    icon: 'text-white',
    glow: 'group-hover:shadow-amber-100',
  },
  red: {
    chip: 'bg-gradient-to-br from-rose-500 to-red-600',
    icon: 'text-white',
    glow: 'group-hover:shadow-rose-100',
  },
};

export const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, color, animate, onClick, hint }) => {
  const styles = COLOR_STYLES[color];
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      onClick={onClick}
      title={hint}
      className={`group bg-gradient-to-b from-white to-slate-50/60 p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-gray-200 transition-all duration-200 animate-slide-up text-left w-full ${styles.glow} ${onClick ? 'cursor-pointer' : ''} ${animate ? 'animate-pulse' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
            {label}
          </p>
          <h3 className="text-2xl font-black text-gray-900 tracking-tight leading-none">
            {value}
          </h3>
          {hint && (
            <p className="text-[10px] font-semibold text-gray-400 mt-1.5 leading-snug">{hint}</p>
          )}
        </div>
        <div
          className={`p-2.5 rounded-xl shadow-md ${styles.chip} ${styles.icon} shrink-0 group-hover:scale-105 transition-transform`}
        >
          <Icon size={20} />
        </div>
      </div>
    </Comp>
  );
};
