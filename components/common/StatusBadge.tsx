import React from 'react';
import { Status } from '../../types';

interface StatusBadgeProps {
  status: Status;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let styles = '';
  let dotColor = '';

  switch (status) {
    case 'Available':
    case 'Completed':
      styles = 'bg-green-100 text-green-700';
      dotColor = 'bg-green-500';
      break;
    case 'Busy':
    case 'Pending':
    case 'Urgent':
      styles = 'bg-amber-100 text-amber-700';
      dotColor = 'bg-amber-500';
      break;
    case 'Offline':
    case 'Cancelled':
      styles = 'bg-gray-100 text-gray-600';
      dotColor = 'bg-gray-400';
      break;
    case 'In Progress':
      styles = 'bg-blue-100 text-blue-700';
      dotColor = 'bg-blue-500';
      break;
    default:
      styles = 'bg-gray-100 text-gray-600';
      dotColor = 'bg-gray-400';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles}`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`}></span>
      {status}
    </span>
  );
};