import React, { useMemo } from 'react';
import { Users, Clock, FileText, CheckCircle, MoreHorizontal, CheckCircle2 } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { ActivityTrendChart, StatusDistributionChart } from '../components/Charts';
import { Metric, Partner, SupportRequest, SupportLog } from '../../types'; 
import { getGlobalLogs, subscribeToLogs } from '../../utils/globalState'; // Import getGlobalLogs

interface DashboardProps {
  partner: Partner;
  requests: SupportRequest[];
  logs?: SupportLog[]; // Add logs to props
}

export const Dashboard: React.FC<DashboardProps> = ({ partner, requests, logs = [] }) => {
  const [supportDeliveredCount, setSupportDeliveredCount] = React.useState(getGlobalLogs().length); // Use getter
  const [animateSupportCard, setAnimateSupportCard] = React.useState(false);

  React.useEffect(() => {
    // Set initial count
    setSupportDeliveredCount(getGlobalLogs().length); // Use getter

    const unsubscribe = subscribeToLogs((updatedLogs) => {
      setSupportDeliveredCount(updatedLogs.length);
      setAnimateSupportCard(true);
      const timer = setTimeout(() => setAnimateSupportCard(false), 500); // Animation duration
      return () => clearTimeout(timer);
    });

    return () => unsubscribe();
  }, []);
  // Calculate stats based on the live PROPS for this partner
  const stats = useMemo(() => {
    // Filter requests by the logged-in partner's name
    const partnerRequests = requests.filter(r => r.assignedPartnerName === partner.name);
    
    // Status Logic for Assignments
    const active = partnerRequests.filter(r => ['Resolved', 'Active', 'Completed'].includes(r.status)).length;
    const pending = partnerRequests.filter(r => ['Pending', 'Open'].includes(r.status)).length;
    
    // Logic for Logs (Support Delivered)
    const totalHours = logs.reduce((acc, log) => acc + (log.hours || 0), 0);
    const completedSessions = logs.length;

    const rateTypeCounts = logs.reduce((acc, log) => {
      const rateType = log.category || 'N/A';
      acc[rateType] = (acc[rateType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostFrequentRateType = Object.keys(rateTypeCounts).length > 0
      ? Object.entries(rateTypeCounts).reduce((a, b) => a[1] > b[1] ? a : b)[0]
      : 'Per Hour';

    return { active, pending, total: partnerRequests.length, totalHours, completedSessions, mostFrequentRateType };
  }, [partner, requests, logs]);

      const metrics: Metric[] = [
        {
          label: 'Assigned Students',
          value: stats.total.toString(),
          trend: 8,
          trendLabel: 'from last month',
          icon: Users,
          color: 'bg-blue-500',
        },
        {
          label: 'Support Delivered (MTD)',
          value: supportDeliveredCount.toString(),
          trend: 12, // Placeholder
          trendLabel: 'from last month', // Placeholder
          icon: CheckCircle2,
          color: 'bg-green-500',
          animate: animateSupportCard, // Pass animate prop
        },
        {
          label: 'Pending Assignments',
          value: stats.pending.toString(),
          trend: stats.pending > 0 ? 100 : 0,
          trendLabel: 'requires action',
          icon: FileText,
          color: 'bg-orange-400',
        },
        {
          label: 'Sessions Completed',
          value: stats.completedSessions.toString(), // Use dynamic value
          trend: 2,
          trendLabel: 'from last month',
          icon: CheckCircle,
          color: 'bg-purple-500',
        },
      ];
  // Derive recent list from props
  const recentList = requests
    .filter(r => r.assignedPartnerName === partner.name)
    .slice(0, 5); // Just show top 5

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
          <p className="text-gray-600 text-sm mt-1">Welcome back, {partner.name}. Here is your real-time activity summary.</p>
        </div>
        <div className="flex gap-2">
           <button className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">
            Last 30 Days
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center shadow-sm">
            <FileText className="w-4 h-4 mr-2" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric, idx) => (
          <StatCard key={idx} metric={metric} />
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Support Hours Trend</h3>
            <button className="text-gray-400 hover:text-gray-600">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <ActivityTrendChart />
        </div>

        {/* Distribution Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Student Risk Distribution</h3>
             <button className="text-gray-400 hover:text-gray-600">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <StatusDistributionChart />
        </div>
      </div>

       {/* Detailed Table Section */}
       <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
         <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
           <h3 className="text-lg font-bold text-gray-900">Recent Assignments</h3>
           <div className="flex gap-2">
             <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded text-xs font-medium">All Subjects</span>
             <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded text-xs font-medium">Active Only</span>
           </div>
         </div>
         <div className="overflow-x-auto">
           <table className="w-full text-left border-collapse">
             <thead>
               <tr className="bg-gray-50 border-b border-gray-100">
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Submitted</th>
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                 <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Action</th>
               </tr>
             </thead>
             <tbody className="divide-y divide-gray-100">
               {recentList.map((req, i) => (
                 <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                   <td className="px-6 py-4 text-sm font-medium text-gray-900">{req.user.name}</td>
                   <td className="px-6 py-4 text-sm text-gray-600">{req.user.details}</td>
                   <td className="px-6 py-4 text-sm text-gray-600">{req.category}</td>
                   <td className="px-6 py-4 text-sm text-gray-600">{req.submittedDate}</td>
                   <td className="px-6 py-4">
                     <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                       ['Resolved', 'Active', 'Completed'].includes(req.status) ? 'bg-green-100 text-green-700' :
                       req.status === 'Open' ? 'bg-blue-100 text-blue-700' :
                       'bg-yellow-100 text-yellow-700'
                     }`}>
                       {req.status}
                     </span>
                   </td>
                   <td className="px-6 py-4 text-right">
                     <button className="text-blue-600 hover:text-blue-800 text-xs font-medium">View Details</button>
                   </td>
                 </tr>
               ))}
               {recentList.length === 0 && (
                 <tr>
                   <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                     No assignments found for your organization.
                   </td>
                 </tr>
               )}
             </tbody>
           </table>
         </div>
       </div>
    </div>
  );
};