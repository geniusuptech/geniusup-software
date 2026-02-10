import React, { useState } from 'react';
import { CheckCircle, XCircle, Clock, User, MessageSquare, PlusCircle, Calendar, Mail, Phone } from 'lucide-react';
import { Partner, SupportRequest } from '../../types';
import { addNotification } from '../../utils/globalState';

interface AssignmentsProps {
  partner: Partner;
  requests: SupportRequest[];
  onUpdateRequests: React.Dispatch<React.SetStateAction<SupportRequest[]>>;
  onLogSession: (studentName: string) => void;
  onMessage: (studentName: string) => void;
}

export const Assignments: React.FC<AssignmentsProps> = ({
  partner,
  requests,
  onUpdateRequests,
  onLogSession,
  onMessage
}) => {
  const [activeTab, setActiveTab] = useState<'incoming' | 'active'>('incoming');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filter requests for THIS partner from the global list
  const partnerRequests = requests.filter(r => r.assignedPartnerName === partner.name);

  // Categorize
  const incomingRequests = partnerRequests.filter(r => r.status === 'Pending' || r.status === 'Open');
  const activeAssignments = partnerRequests.filter(r => r.status !== 'Pending' && r.status !== 'Open');



  const handleAcceptAssignment = (requestId: string) => {
    // 1. Update Global State (Simulating Database Update)
    onUpdateRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        // Change status to 'Active' to signify the partner has taken it
        // Ensure we reinforce the partner ID linkage
        return { ...r, status: 'Active', assignedPartnerId: partner.id };
      }
      return r;
    }));

    // 2. Find the request for the toast message
    const request = requests.find(r => r.id === requestId);

    // 3. Show notification
    setToastMessage(`Assignment Accepted! Student ${request?.user.name} and Coordinator have been notified.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleDeclineAssignment = (requestId: string) => {
    // 1. Update Global State to reset the request
    onUpdateRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        // Reset status to 'Open' and clear assigned partner
        return { ...r, status: 'Open', assignedPartnerName: undefined, assignedPartnerId: undefined };
      }
      return r;
    }));

    // 2. Show notification
    setToastMessage("Assignment Declined. The Coordinator has been notified for reassignment.");
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleCompleteAssignment = (requestId: string) => {
    // Just update the request. The broadcast in PartnerApp will send it out.
    // Relies on App.tsx to catch the change and notify.

    onUpdateRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        return { ...r, status: 'Completed' as any };
      }
      return r;
    }));

    setToastMessage("Assignment marked as Completed.");
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 relative animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-gray-900 text-white px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 animate-fade-in-up">
          <div className="bg-green-500 rounded-full p-1">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
          <div>
            <h4 className="font-bold text-sm">Action Confirmed</h4>
            <p className="text-xs text-gray-300">{toastMessage}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Assignments Management</h2>
          <p className="text-gray-600 text-sm mt-1">Review incoming requests from coordinators and manage active students.</p>
        </div>

      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('incoming')}
            className={`
              whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors
              ${activeTab === 'incoming'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Incoming Requests
            <span className={`py-0.5 px-2.5 rounded-full text-xs transition-colors ${incomingRequests.length > 0 ? 'bg-red-100 text-red-600 font-bold' : 'bg-gray-100 text-gray-600'}`}>
              {incomingRequests.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`
              whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors
              ${activeTab === 'active'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Active Students
            <span className="bg-gray-100 text-gray-600 py-0.5 px-2.5 rounded-full text-xs">{activeAssignments.length}</span>
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {activeTab === 'incoming' ? (
          <>
            {incomingRequests.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-xl border border-gray-100 shadow-sm">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-900">All Caught Up!</h3>
                <p className="text-gray-500 mt-2">No new assignment requests pending from the coordinator.</p>
              </div>
            ) : (
              incomingRequests.map((req) => (
                <div key={req.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-6 transition-shadow hover:shadow-md animate-fade-in">
                  {/* Left: User Info */}
                  <div className="flex-shrink-0 md:w-64 border-b md:border-b-0 md:border-r border-gray-100 pb-4 md:pb-0 md:pr-6">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 overflow-hidden">
                        {req.user.image ? <img src={req.user.image} className="w-full h-full object-cover" alt={req.user.name} /> : <User className="w-6 h-6" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">{req.user.name}</h4>
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{req.category}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">{req.user.details}</p>
                    <div className="flex items-center text-xs text-gray-400">
                      <Clock className="w-3.5 h-3.5 mr-1" />
                      Submitted: {req.submittedDate}
                    </div>

                    {/* Contact details for incoming request */}
                    {(req.user.email || req.user.phone) && (
                      <div className="mt-3 pt-3 border-t border-gray-100 flex flex-col gap-2">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Contact Info</p>
                        {req.user.email && (
                          <a href={`mailto:${req.user.email}`} className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 transition-colors">
                            <Mail size={14} /> {req.user.email}
                          </a>
                        )}
                        {req.user.phone && (
                          <a href={`tel:${req.user.phone}`} className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 transition-colors">
                            <Phone size={14} /> Phone: {req.user.phone}
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Middle: Request Content */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">Request Details</span>
                      {req.tag === 'Urgent' && <span className="bg-red-50 text-red-600 text-xs px-2 py-1 rounded font-medium border border-red-100">Urgent Priority</span>}
                    </div>
                    <h5 className="font-semibold text-gray-900 mb-2">{req.description}</h5>
                    <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600 border border-gray-100">
                      <p className="font-medium text-gray-700 mb-1">Coordinator Note:</p>
                      <p>Student requires support. Please review capacity and accept if available.</p>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex-shrink-0 flex flex-row md:flex-col gap-3 justify-center md:border-l border-gray-100 md:pl-6 pt-4 md:pt-0">
                    <button
                      onClick={() => handleAcceptAssignment(req.id)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Accept
                    </button>
                    <button
                      onClick={() => handleDeclineAssignment(req.id)}
                      className="flex-1 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-sm font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        ) : (
          /* Active Students List */
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Support Type</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activeAssignments.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold overflow-hidden">
                          {req.user.image ? <img src={req.user.image} className="w-full h-full object-cover" /> : req.user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{req.user.name}</p>
                          <p className="text-xs text-gray-500">{req.user.details}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{req.category}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => onLogSession(req.user.name)}
                          className="flex items-center gap-1.5 text-blue-600 hover:text-blue-800 text-xs font-medium bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Log Session
                        </button>
                        <button
                          onClick={() => onMessage(req.user.name)}
                          className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
                          title="Message Student"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>

                        {/* New Contact Quick-Actions */}
                        {req.user.email && (
                          <a
                            href={`mailto:${req.user.email}`}
                            className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-full transition-colors"
                            title={`Email ${req.user.name}`}
                          >
                            <Mail className="w-4 h-4" />
                          </a>
                        )}
                        {req.user.phone && (
                          <a
                            href={`tel:${req.user.phone}`}
                            className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-full transition-colors"
                            title={`Call ${req.user.name}`}
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}

                        {req.status !== 'Completed' && (
                          <button
                            onClick={() => handleCompleteAssignment(req.id)}
                            className="flex items-center gap-1.5 text-green-600 hover:text-green-800 text-xs font-medium bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-colors"
                            title="Mark as Completed"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            Done
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {activeAssignments.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">
                      No active students found. Accept requests to start.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};