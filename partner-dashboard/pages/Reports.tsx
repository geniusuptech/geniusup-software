import React, { useMemo } from 'react';
import { Download, UploadCloud, FileText, CheckCircle } from 'lucide-react';
import { SupportLog } from '../../types';

interface ReportsProps {
  logs?: SupportLog[];
}

export const Reports: React.FC<ReportsProps> = ({ logs = [] }) => {
  
  // Calculate stats dynamically
  const stats = useMemo(() => {
    const totalHours = logs.reduce((acc, log) => acc + log.hours, 0);
    const totalCost = logs.reduce((acc, log) => acc + (log.cost || 0), 0);
    // Count unique students
    const uniqueStudents = new Set(logs.map(log => log.studentId)).size;
    
    return { totalHours, totalCost, uniqueStudents };
  }, [logs]);

  // Determine submission status visuals
  const hasLogs = logs.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reports & Invoices</h2>
          <p className="text-gray-500 text-sm mt-1">Generate monthly summaries and upload invoices.</p>
        </div>
        <div className="flex gap-2">
           <select className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 outline-none focus:border-blue-500">
            <option>January 2026</option>
            <option>December 2025</option>
            <option>November 2025</option>
          </select>
          <select className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 outline-none focus:border-blue-500">
            <option value="all">All Programs</option>
            <option value="active">Active Programs</option>
            <option value="archived">Archived Programs</option>
          </select>
        </div>
      </div>

      {/* Monthly Summary Cards - DYNAMIC */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Total Hours</p>
             <h3 className="text-3xl font-bold text-gray-900">{stats.totalHours}h</h3>
           </div>
           <div className="p-3 bg-blue-100 rounded-lg text-blue-600">
             <ClockIcon />
           </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Total Cost</p>
             <h3 className="text-3xl font-bold text-gray-900">R {stats.totalCost.toLocaleString()}</h3>
           </div>
           <div className="p-3 bg-green-100 rounded-lg text-green-600">
             <DollarIcon />
           </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Students Supported</p>
             <h3 className="text-3xl font-bold text-gray-900">{stats.uniqueStudents}</h3>
           </div>
           <div className="p-3 bg-purple-100 rounded-lg text-purple-600">
             <UsersIcon />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Actions Area */}
        <div className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900">Actions</h3>
          
          <div className="flex flex-col gap-4">
             {/* Download CSV */}
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-900">Download Student Breakdown</h4>
                  <p className="text-xs text-gray-500">CSV format, includes all session logs</p>
                </div>
              </div>
              <span className="text-blue-600 text-sm font-medium">Download</span>
            </div>

            {/* Upload Invoice */}
            <div className="flex items-center justify-between p-4 border-dashed border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 group-hover:bg-gray-200 transition-colors">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-900">Upload Invoice PDF</h4>
                  <p className="text-xs text-gray-500">Max size 5MB</p>
                </div>
              </div>
               <span className="text-gray-500 text-sm font-medium">Browse</span>
            </div>
          </div>
        </div>

        {/* Status Area */}
        <div className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Submission Status</h3>
          
          <div className="relative">
             <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
             
             {/* Step 1: Logs Submitted */}
             <div className="relative flex gap-4 mb-8">
               <div className={`w-8 h-8 rounded-full border-2 border-white shadow flex items-center justify-center flex-shrink-0 z-10 ${hasLogs ? 'bg-green-500' : 'bg-gray-200'}`}>
                 {hasLogs ? <CheckCircle className="w-4 h-4 text-white" /> : <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>}
               </div>
               <div>
                 <h4 className={`text-sm font-bold ${hasLogs ? 'text-gray-900' : 'text-gray-400'}`}>Logs Submitted</h4>
                 <p className="text-xs text-gray-500 mt-0.5">{hasLogs ? 'Logs recorded for this period' : 'No logs recorded yet'}</p>
               </div>
             </div>

              {/* Step 2: Invoice Pending */}
              <div className="relative flex gap-4 mb-8">
               <div className={`w-8 h-8 rounded-full border-2 border-white shadow flex items-center justify-center flex-shrink-0 z-10 ${hasLogs ? 'bg-blue-500' : 'bg-gray-200'}`}>
                 {hasLogs ? <div className="w-2.5 h-2.5 bg-white rounded-full animate-pulse"></div> : <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>}
               </div>
               <div>
                 <h4 className={`text-sm font-bold ${hasLogs ? 'text-gray-900' : 'text-gray-400'}`}>Invoice Upload Pending</h4>
                 <p className="text-xs text-gray-500 mt-0.5">Waiting for partner upload</p>
               </div>
             </div>

             {/* Step 3: Payment */}
             <div className="relative flex gap-4">
               <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white shadow flex items-center justify-center flex-shrink-0 z-10">
                 <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
               </div>
               <div>
                 <h4 className="text-sm font-bold text-gray-400">Payment Approved</h4>
                 <p className="text-xs text-gray-400 mt-0.5">Pending previous steps</p>
               </div>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
};

// Icons specific to this file to avoid cluttering generic icon imports if not needed elsewhere
const ClockIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const DollarIcon = () => (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const UsersIcon = () => (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);