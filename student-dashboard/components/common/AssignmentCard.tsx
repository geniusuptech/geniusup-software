import React from 'react';
import { Clock, Calendar, AlertCircle } from 'lucide-react';

interface AssignmentCardProps {
  title: string;
  course: string;
  dueDate: string;
  status: 'pending' | 'submitted' | 'graded' | 'overdue';
  description?: string;
  points?: number;
  grade?: string;
}

export const AssignmentCard: React.FC<AssignmentCardProps> = ({ 
  title, 
  course, 
  dueDate, 
  status, 
  description,
  points,
  grade 
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'graded':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'overdue':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'overdue':
        return <AlertCircle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
          <p className="text-sm text-gray-600">{course}</p>
        </div>
        
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(status)}`}>
          {getStatusIcon(status)}
          <span className="capitalize">{status}</span>
        </div>
      </div>

      {description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{description}</p>
      )}

      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-1 text-gray-600">
          <Calendar size={14} />
          <span>Due: {dueDate}</span>
        </div>
        
        <div className="flex items-center gap-3">
          {points && (
            <span className="text-gray-600">{points} pts</span>
          )}
          {grade && (
            <span className="font-semibold text-[#1E71B8]">{grade}</span>
          )}
        </div>
      </div>
    </div>
  );
};