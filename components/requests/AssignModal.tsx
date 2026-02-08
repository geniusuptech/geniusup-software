import React from 'react';
import { ChevronRight, X } from 'lucide-react';
import { Partner } from '../../types';

export const AssignModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onAssign: (partner: Partner) => void;
  category: string;
  partners: Partner[];
}> = ({ isOpen, onClose, onAssign, category, partners }) => {
  if (!isOpen) return null as any;

  const isWellness = category.toLowerCase().includes('wellness');
  const availablePartners = partners.filter(p =>
    p.status === 'Available' && (isWellness ? p.role.includes('Wellness') : !p.role.includes('Wellness'))
  );

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in duration-200 border border-gray-100">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Select Available Provider</h3>
            <p className="text-xs text-gray-500 font-medium mt-0.5">{availablePartners.length} Partners Ready</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-3 space-y-1.5 max-h-[60vh] overflow-y-auto">
          {availablePartners.length > 0 ? (
            availablePartners.map(p => {
              const initials = p.name
                .split(' ')
                .map(n => n[0])
                .join('')
                .toUpperCase();
              return (
                <div
                  key={p.id}
                  onClick={() => onAssign(p)}
                  className="p-3 border border-gray-100 rounded-lg hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer flex items-center gap-4 group transition-all"
                >
                  <div
                    className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-white shadow-sm shrink-0 ${
                      p.role.includes('Wellness') ? 'bg-purple-600' : 'bg-blue-600'
                    }`}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-900 truncate group-hover:text-blue-600">{p.name}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-medium tracking-wider truncate">{p.specialization}</p>
                  </div>
                  <ChevronRight size={14} className="text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-gray-400 text-sm font-medium italic">
              No available partners found matching this request.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
