import React from 'react';
import { Calendar as CalendarIcon, MoreVertical, Tag, User } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SupportRequest } from '../../types';

export const RequestItem: React.FC<{
  request: SupportRequest;
  onAssign: (req: SupportRequest) => void;
}> = ({ request, onAssign }) => {
  const isNew = request.status === 'Open';
  const categoryPrefix = request.category.split(' ')[0];
  const initials = request.user.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase();
  const avatarColors: Record<string, string> = {
    Academic: 'bg-blue-600',
    Wellness: 'bg-purple-600',
    Technical: 'bg-indigo-600',
    Financial: 'bg-rose-600'
  };

  return (
    <div
      className={`bg-white rounded-xl border p-6 flex flex-col md:flex-row gap-6 hover:shadow-md transition-shadow border-gray-200 ${
        isNew ? 'ring-1 ring-blue-500/10 bg-blue-50/5' : ''
      }`}
    >
      <div
        className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm ${
          avatarColors[categoryPrefix] || 'bg-gray-400'
        }`}
      >
        {initials}
      </div>
      <div className="flex-1 space-y-2.5 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-lg font-bold text-gray-900 leading-none">{request.user.name}</h3>
          <StatusBadge status={request.status} />
          {isNew && (
            <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full tracking-wider">NEW</span>
          )}
        </div>
        <p className="text-sm font-medium text-gray-500 leading-none">
          {request.category} • {request.user.details}
        </p>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Request ID: #{request.requestId}</p>
        <p className="text-sm text-gray-600 leading-relaxed max-w-4xl">{request.description}</p>
        <div className="flex flex-wrap items-center gap-6 pt-1 text-[10px] font-bold text-gray-400 uppercase tracking-wide">
          <div className="flex items-center gap-1.5 shrink-0">
            <CalendarIcon size={14} /> Submitted: {request.submittedDate}
          </div>
          {(request.assignedPartnerName || request.secondaryLabel) && (
            <div className="flex items-center gap-1.5 text-gray-700 shrink-0">
              <User size={14} className="text-gray-400" />
              {request.secondaryLabel || 'Assigned'}: <span className="text-blue-600 font-bold">{request.secondaryDate || request.assignedPartnerName}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 shrink-0">
            <Tag size={14} /> {request.tag}
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-between items-end min-w-[160px] shrink-0">
        <button className="text-gray-300 hover:text-gray-500 transition-colors p-1">
          <MoreVertical size={20} />
        </button>
        <div className="mt-4 md:mt-0 w-full text-right">
          {isNew ? (
            <button
              onClick={() => onAssign(request)}
              className="w-full px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 shadow-sm transition-all active:scale-95"
            >
              Assign Partner
            </button>
          ) : (
            <div className="inline-block">
              <StatusBadge status={request.status} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
