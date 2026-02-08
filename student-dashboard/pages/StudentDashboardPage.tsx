import React from 'react';
import { TrendingUp, AlertTriangle, CheckCircle, Clock, Users } from 'lucide-react';
import { SupportRequest, Student } from '../../types';

interface StudentDashboardProps {
  requests: SupportRequest[];
  currentStudent: Student;
  onViewRequest: (id: string) => void;
}

export const StudentDashboardPage: React.FC<StudentDashboardProps> = ({ requests, currentStudent, onViewRequest }) => {
  return (
    <div className="min-h-screen bg-gray-50 pt-16 pl-64">
      <div className="p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Hello, {currentStudent.name.split(' ')[0]}!</h1>
            <p className="text-gray-600">Here is your academic overview for the semester:</p>
          </div>
          <button className="px-6 py-3 bg-[#1E71B8] text-white font-semibold rounded-lg hover:bg-[#155c95] transition-colors whitespace-nowrap">
            Request Support
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          {/* Academic Progress */}
          <div className="bg-white rounded-lg p-4 sm:p-6 text-center border border-gray-200">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <TrendingUp className="text-[#1E71B8]" size={20} />
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mb-2">Academic Progress</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900">45%</p>
          </div>

          {/* Risk Level */}
          <div className="bg-white rounded-lg p-4 sm:p-6 text-center border border-gray-200">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <AlertTriangle className="text-red-600" size={20} />
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mb-2">Risk Level</p>
            <p className="text-xl sm:text-2xl font-bold text-red-600">AT RISK</p>
          </div>

          {/* Support Assigned */}
          <div className="bg-white rounded-lg p-4 sm:p-6 text-center border border-gray-200">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 ${requests.some(r => !!r.assignedPartnerName) ? 'bg-green-100' : 'bg-gray-100'} rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4`}>
              <CheckCircle className={requests.some(r => !!r.assignedPartnerName) ? 'text-green-600' : 'text-gray-400'} size={20} />
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mb-2">Support Assigned</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{requests.some(r => !!r.assignedPartnerName) ? 'Yes' : 'None'}</p>
          </div>

          {/* Current GPA */}
          <div className="bg-white rounded-lg p-4 sm:p-6 text-center border border-gray-200">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <Clock className="text-purple-600" size={20} />
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mb-2">Current GPA</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900">45%</p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Performance Trend */}
          <div className="lg:col-span-2 bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Performance Trend</h3>

            {/* Chart Container */}
            <div className="relative h-64">
              <svg className="w-full h-full" viewBox="0 0 400 200">
                {/* Grid lines */}
                <defs>
                  <pattern id="grid" width="50" height="25" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 25" fill="none" stroke="#f3f4f6" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />

                {/* Y-axis labels */}
                <text x="20" y="20" className="fill-gray-400 text-xs">100</text>
                <text x="20" y="70" className="fill-gray-400 text-xs">75</text>
                <text x="20" y="120" className="fill-gray-400 text-xs">50</text>
                <text x="20" y="170" className="fill-gray-400 text-xs">25</text>
                <text x="30" y="195" className="fill-gray-400 text-xs">0</text>

                {/* X-axis labels */}
                <text x="70" y="195" className="fill-gray-400 text-xs">Term 1</text>
                <text x="150" y="195" className="fill-gray-400 text-xs">Term 2</text>
                <text x="230" y="195" className="fill-gray-400 text-xs">Term 3</text>
                <text x="310" y="195" className="fill-gray-400 text-xs">Term 4</text>

                {/* Performance Line */}
                <polyline
                  points="80,100 160,110 240,130 320,140"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data points */}
                <circle cx="80" cy="100" r="4" fill="#DC2626" />
                <circle cx="160" cy="110" r="4" fill="#DC2626" />
                <circle cx="240" cy="130" r="4" fill="#DC2626" />
                <circle cx="320" cy="140" r="4" fill="#DC2626" />

                {/* Score labels */}
                <text x="75" y="90" className="fill-gray-600 text-xs font-medium">65</text>
                <text x="155" y="100" className="fill-gray-600 text-xs font-medium">58</text>
                <text x="235" y="120" className="fill-gray-600 text-xs font-medium">52</text>
                <text x="315" y="130" className="fill-gray-600 text-xs font-medium">45</text>
              </svg>
            </div>
          </div>

          {/* Support Status */}
          <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Support Status</h3>

            {requests.length > 0 ? (
              <>
                <div className="mb-6">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 ${requests[0].status === 'Open' ? 'bg-yellow-100' : 'bg-blue-100'} rounded-full flex items-center justify-center mb-4`}>
                    <Users className={requests[0].status === 'Open' ? 'text-yellow-600' : 'text-blue-600'} size={20} />
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-medium">
                    {requests[0].status === 'Open'
                      ? "Your request is currently being reviewed by our coordinator."
                      : `Your ${requests[0].category.toLowerCase()} is being handled. Assigned to ${requests[0].assignedPartnerName || 'a partner'}.`}
                  </p>
                </div>

                <button
                  onClick={() => onViewRequest(requests[0].id)}
                  className="w-full py-2 sm:py-3 bg-[#1E71B8] text-white font-semibold rounded-lg hover:bg-[#155c95] transition-colors text-sm sm:text-base"
                >
                  View Request Details
                </button>
              </>
            ) : (
              <div className="py-8 text-center bg-gray-50 rounded-lg border border-dashed border-gray-200">
                <p className="text-sm text-gray-400 italic">No active support requests.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};