import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export const AlertBanner: React.FC<{ message: string }> = ({ message }) => {
  if (!message) return null as any;
  return (
    <div className="fixed top-24 right-8 bg-blue-600 text-white px-6 py-3 rounded-xl shadow-2xl z-[150] animate-in slide-in-from-right duration-500 flex items-center gap-3">
      <CheckCircle2 size={18} />
      <p className="text-sm font-bold tracking-tight">{message}</p>
    </div>
  );
};
