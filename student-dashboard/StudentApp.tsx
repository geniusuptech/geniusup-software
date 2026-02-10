import React, { useState, useEffect } from 'react';
import { StudentSidebar } from './components/layout/StudentSidebar';
import { StudentHeader } from './components/layout/StudentHeader';
import { StudentLoginPage } from './pages/StudentLoginPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentSettingsPage } from './pages/StudentSettingsPage';
import { StudentCoursesPage } from './pages/StudentCoursesPage';
import { StudentMessagesPage } from './pages/StudentMessagesPage';
import { studentApi } from './services/studentApiService';
import { Student, StudentPageID } from './types';
import { SupportRequest } from '../types';
import { ClipboardList, Heart, Settings, DollarSign, X } from 'lucide-react';
import { requestService } from './services/requestService';
import { useSync } from '@/useSync';
import {
  getGlobalMessages, subscribeToMessages, updateGlobalMessages,
  SelectedRecipientState, updateGlobalSelectedRecipient, subscribeToSelectedRecipient, getGlobalSelectedRecipient,
  getGlobalStudents, subscribeToStudents, getGlobalRequests, subscribeToRequests, Message,
  getGlobalPartners, updateGlobalTyping, initializeGlobalStateForStudent, updateGlobalRequests, updateGlobalPartners,
  getGlobalCoordinatorStatus, updateGlobalCoordinatorStatus, subscribeToCoordinatorStatus,
  updateGlobalStudentStatus, getGlobalStudentStatus, subscribeToStudentStatus,
  addNotification, markMessageRead, Attachment
} from '../utils/globalState';

export const StudentApp: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [currentPage, setCurrentPage] = useState<StudentPageID>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [wellnessResponses, setWellnessResponses] = useState<Record<string, any>>({});
  const [allMessages, setAllMessages] = useState<Message[]>(getGlobalMessages());
  const [selectedRecipientForMessages, setSelectedRecipientForMessages] = useState<SelectedRecipientState | null>(null);
  const [localStudents, setLocalStudents] = useState<Student[]>(getGlobalStudents());
  const [localRequests, setLocalRequests] = useState<SupportRequest[]>(getGlobalRequests());
  const [wellnessAssessment, setWellnessAssessment] = useState<any>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<SupportRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleSelection = (selected: SelectedRecipientState | null) => {
      if (selected && selected.recipientId) {
        setCurrentPage('messages');
      }
    };
    const unsubscribe = subscribeToSelectedRecipient(handleSelection);
    return () => unsubscribe();
  }, []);

  const { broadcast, sendDirect } = useSync(
    'student',
    currentStudent ? currentStudent.id : 'student-default',
    (envelope: any) => {
      if (envelope.type === 'TYPING') {
        updateGlobalTyping(envelope.from, envelope.data.isTyping);
      }

      if (envelope.type === 'UPDATE_REQUESTS') {
        const oldRequests = getGlobalRequests();
        const newRequests = envelope.data;
        updateGlobalRequests(newRequests);

        // Check for relevant status changes
        if (currentStudent?.id) {
          const oldReq = oldRequests.find(r => r.user.id === currentStudent.id);
          const newReq = newRequests.find((r: any) => r.user.id === currentStudent.id);

          if (newReq && (!oldReq || oldReq.status !== newReq.status)) {
            // Check for Assigned (Pending), Accepted (Active) or Resolved status
            if (['Pending', 'Active', 'Resolved'].includes(newReq.status)) {
              // Deduplicate across tabs using localStorage
              const notifKey = `notif_student_${newReq.id}_${newReq.status}`;
              const lastNotifTime = parseInt(localStorage.getItem(notifKey) || '0');

              if (Date.now() - lastNotifTime > 5000) {
                localStorage.setItem(notifKey, Date.now().toString());

                let msg = `Your support request is now ${newReq.status === 'Active' ? 'Accepted' : newReq.status}`;
                if (newReq.status === 'Pending') msg = `A partner has been assigned to your request: ${newReq.assignedPartnerName}`;

                addNotification({
                  type: 'request',
                  title: 'Request Updated',
                  message: msg,
                  link: '/support',
                  targetRole: 'student',
                  targetUserId: currentStudent.id
                });
              }
            }
          }
        }
      }

      if (envelope.type === 'PARTNER_STATUS') {
        const { partnerId, status } = envelope.data;
        updateGlobalPartners(prev => prev.map(p => p.id === partnerId ? { ...p, status } : p));
      }

      if (envelope.type === 'COORDINATOR_STATUS') {
        updateGlobalCoordinatorStatus(envelope.data);
        addNotification({
          type: 'status',
          title: 'Coordinator Status Update',
          message: `Student coordinator is now ${envelope.data.status}`,
          link: '/messages',
          targetRole: 'student'
        });
      }

      if (envelope.type === 'STUDENT_STATUS') {
        updateGlobalStudentStatus(envelope.data);
      }

      if (envelope.type === 'DIRECT_CHAT') {
        const incomingMessage: Message = {
          id: envelope.data.id || Date.now(),
          sender: (envelope.senderRole || 'partner') as any,
          text: envelope.data.text,
          time: envelope.data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          studentId: envelope.data.studentId || (envelope.senderRole === 'student' ? envelope.from : (envelope.targetId?.startsWith('s') ? envelope.targetId : currentStudent?.id)),
          coordinatorId: envelope.data.coordinatorId || (envelope.senderRole === 'coordinator' ? envelope.from : (envelope.targetId?.startsWith('admin') ? envelope.targetId : undefined)),
          partnerId: envelope.data.partnerId || (envelope.senderRole === 'partner' ? envelope.from : (envelope.targetId?.startsWith('p') ? envelope.targetId : undefined)),
          isRead: false,
          attachment: envelope.data.attachment
        };

        // Deduplicate
        const currentMessages = getGlobalMessages();
        if (!currentMessages.some(m => m.id === incomingMessage.id)) {
          updateGlobalMessages([...currentMessages, incomingMessage]);

          // Privacy Rule: Student should NOT be notified of Partner-Coordinator chats
          const isPartnerCoordinatorChat = incomingMessage.partnerId && incomingMessage.coordinatorId && !incomingMessage.studentId;
          const isStudentInvolved = incomingMessage.studentId === currentStudent?.id;

          if (!isPartnerCoordinatorChat && isStudentInvolved) {
            addNotification({
              type: 'message',
              title: 'New Message',
              message: `New message from ${envelope.senderRole || 'user'}`,
              link: '/messages',
              targetRole: 'student'
            });
          }
        }
      }
    }
  );



  // Check for existing session on mount
  useEffect(() => {
    const savedSession = localStorage.getItem('studentSession');
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession);
        setCurrentStudent(session);
        setIsLoggedIn(true);
        initializeGlobalStateForStudent(session.id);
      } catch (error) {
        localStorage.removeItem('studentSession');
      }
    }
  }, []);

  // Effects to subscribe to global state changes for messages, students, and requests
  useEffect(() => {
    const unsubscribeMessages = subscribeToMessages((updatedMessages) => setAllMessages(updatedMessages));
    const unsubscribeSelectedRecipient = subscribeToSelectedRecipient((selected) => setSelectedRecipientForMessages(selected));
    const unsubscribeStudents = subscribeToStudents((updatedStudents) => setLocalStudents(updatedStudents));
    const unsubscribeRequests = subscribeToRequests((updatedRequests) => setLocalRequests(updatedRequests));

    return () => {
      unsubscribeMessages();
      unsubscribeSelectedRecipient();
      unsubscribeStudents();
      unsubscribeRequests();
    };
  }, []);

  const myRequests = React.useMemo(() => {
    return localRequests.filter(req => req.user.id === currentStudent?.id);
  }, [localRequests, currentStudent]);

  const handleLogin = async (email: string, password: string = 'Student-123') => {
    setIsLoading(true);
    try {
      const result = await studentApi.login(email, password);
      if (result.success && result.student) {
        setCurrentStudent(result.student);
        setIsLoggedIn(true);
        localStorage.setItem('studentSession', JSON.stringify(result.student));
        initializeGlobalStateForStudent(result.student.id);
      } else {
        alert(result.error || 'Login failed');
      }
    } catch (error) {
      alert('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await studentApi.logout();
      setCurrentStudent(null);
      setIsLoggedIn(false);
      setCurrentPage('dashboard');
      localStorage.removeItem('studentSession');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigation = (page: StudentPageID) => {
    setCurrentPage(page);
  };

  const handleSendMessage = (text: string, recipientId: string, recipientType: 'partner' | 'coordinator', attachment?: Attachment) => {
    if (!currentStudent || !recipientId || (!text.trim() && !attachment)) return;

    const messageData: Message = {
      id: Date.now(), // Generate a unique ID for the message
      sender: 'student',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      studentId: currentStudent.id,
      coordinatorId: recipientType === 'coordinator' ? recipientId : undefined,
      partnerId: recipientType === 'partner' ? recipientId : undefined,
      attachment
    };

    sendDirect('DIRECT_CHAT', messageData, recipientId);
    updateGlobalMessages([...getGlobalMessages(), messageData]);
  };

  const handleTyping = (isTyping: boolean, recipientId: string) => {
    sendDirect('TYPING', { isTyping }, recipientId);
  };

  const handleDeleteMessage = (messageId: number) => {
    const updatedMessages = getGlobalMessages().filter(msg => msg.id !== messageId);
    updateGlobalMessages(updatedMessages);
  };

  const handleRequestSubmit = (category: any, description: string) => {
    if (!currentStudent || isSubmitting) return;

    setIsSubmitting(true);

    const newRequest: SupportRequest = {
      id: `r-${Date.now()}`,
      requestId: `REQ-24-${Math.floor(Math.random() * 900) + 100}`,
      user: {
        id: currentStudent.id,
        name: currentStudent.name,
        details: `${currentStudent.program}, ${currentStudent.year} • ${currentStudent.university}`,
        image: currentStudent.avatar,
        email: currentStudent.email,
        phone: currentStudent.phone
      },
      category: category,
      status: 'Open',
      description: description,
      submittedDate: 'Just Now',
      tag: 'Normal',
    };

    const updatedRequests = [newRequest, ...getGlobalRequests()];
    updateGlobalRequests(updatedRequests);
    broadcast('UPDATE_REQUESTS', updatedRequests);

    setSubmissionStatus({ type: 'success', message: "Support request submitted successfully!" });
    setCurrentPage('support');
    setTimeout(() => {
      setSubmissionStatus(null);
      setIsSubmitting(false);
    }, 4000);
  };

  const navigateToMessages = (recipientId: string, recipientType: 'partner' | 'coordinator') => {
    updateGlobalSelectedRecipient({ recipientId, recipientType: recipientType as any });

    // Mark messages as read when navigating to them
    const unreadMessages = getGlobalMessages().filter(m =>
      !m.isRead &&
      ((recipientType === 'partner' && m.partnerId === recipientId) ||
        (recipientType === 'coordinator' && m.coordinatorId === recipientId)) &&
      m.sender !== 'student'
    );

    unreadMessages.forEach(msg => markMessageRead(msg.id));

    setCurrentPage('messages');
  };

  const handleNotificationNavigate = (link: string) => {
    if (link === '/messages') {
      setCurrentPage('messages');
    } else if (link === '/dashboard') {
      setCurrentPage('dashboard');
    } else if (link === '/support') {
      setCurrentPage('support');
    } else if (link === '/grades') {
      setCurrentPage('grades');
    }
  };

  const handleWellnessResponse = (key: string, value: any) => {
    setWellnessResponses(prev => ({ ...prev, [key]: value }));
  };

  const renderCurrentPage = () => {
    if (!isLoggedIn || !currentStudent) return null;

    switch (currentPage) {
      case 'dashboard':
        return (
          <StudentDashboardPage
            requests={myRequests}
            currentStudent={currentStudent}
            onViewRequest={(id) => {
              const req = myRequests.find(r => r.id === id);
              if (req) {
                setSelectedRequestForDetails(req);
                setShowDetailsModal(true);
              }
            }}
          />
        );
      case 'messages':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <StudentMessagesPage
              currentStudentId={currentStudent.id}
              allMessages={allMessages}
              onSendMessage={handleSendMessage}
              onDeleteMessage={handleDeleteMessage}
              onTyping={handleTyping}
            />
          </div>
        );
      case 'grades':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-8">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Academic Results</h1>
                  <p className="text-gray-600">View your transcript and module performance history.</p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                  <button
                    onClick={() => setCurrentPage('submit-marks' as any)}
                    className="px-6 py-3 bg-[#1E71B8] text-white font-semibold rounded-lg hover:bg-[#155c95] transition-colors whitespace-nowrap"
                  >
                    Submit Marks
                  </button>
                  <button
                    onClick={() => setCurrentPage('wellness-survey' as any)}
                    className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
                  >
                    Take Wellness Survey
                  </button>
                </div>
              </div>

              {/* Results Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Computer Programming */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Computer Programming</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-red-500 h-3 rounded-full" style={{ width: '38%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">38%</span>
                  </div>
                </div>

                {/* Data Structures */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Data Structures</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-red-500 h-3 rounded-full" style={{ width: '42%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">42%</span>
                  </div>
                </div>

                {/* Mathematics for CS */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Mathematics for CS</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-orange-500 h-3 rounded-full" style={{ width: '54%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">54%</span>
                  </div>
                </div>

                {/* Computer Systems */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Computer Systems</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-red-500 h-3 rounded-full" style={{ width: '35%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">35%</span>
                  </div>
                </div>

                {/* Physics for Engineers */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Physics for Engineers</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-orange-500 h-3 rounded-full" style={{ width: '58%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">58%</span>
                  </div>
                </div>

                {/* English Communication */}
                <div className="bg-white rounded-lg p-4 sm:p-6 border border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">English Communication</h3>
                  <p className="text-xs sm:text-sm text-gray-500 mb-4">1st Year Semester</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                      <div className="bg-green-500 h-3 rounded-full" style={{ width: '72%' }}></div>
                    </div>
                    <span className="text-base sm:text-lg font-semibold text-gray-900">72%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'support':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">My Support Center</h1>
                  <p className="text-gray-600">Request academic or wellness support from our partner organizations.</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <button
                  onClick={() => setCurrentPage('request-academic')}
                  className="bg-white p-6 rounded-lg border border-gray-200 hover:border-[#1E71B8] hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[#1E71B8] transition-colors">
                    <ClipboardList className="w-6 h-6 text-[#1E71B8] group-hover:text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Academic Support</h3>
                  <p className="text-sm text-gray-600">Get help with coursework, assignments, and study skills</p>
                </button>

                <button
                  onClick={() => setCurrentPage('request-wellness')}
                  className="bg-white p-6 rounded-lg border border-gray-200 hover:border-green-500 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-green-500 transition-colors">
                    <Heart className="w-6 h-6 text-green-600 group-hover:text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Wellness Support</h3>
                  <p className="text-sm text-gray-600">Mental health counseling and stress management</p>
                </button>

                <button
                  onClick={() => setCurrentPage('request-technical')}
                  className="bg-white p-6 rounded-lg border border-gray-200 hover:border-purple-500 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-purple-500 transition-colors">
                    <Settings className="w-6 h-6 text-purple-600 group-hover:text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Technical Support</h3>
                  <p className="text-sm text-gray-600">Help with IT issues and technology problems</p>
                </button>

                <button
                  onClick={() => setCurrentPage('request-financial')}
                  className="bg-white p-6 rounded-lg border border-gray-200 hover:border-orange-500 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-orange-500 transition-colors">
                    <DollarSign className="w-6 h-6 text-orange-600 group-hover:text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Financial Aid</h3>
                  <p className="text-sm text-gray-600">Assistance with fees, funding, and financial planning</p>
                </button>
              </div>

              {/* My Requests Status */}
              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">My Recent Requests</h3>

                <div className="space-y-4">
                  {myRequests.length > 0 ? (
                    myRequests.slice(0, 5).map(req => (
                      <div key={req.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-medium text-gray-900">{req.category}</h4>
                            <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${req.status === 'Open' ? 'bg-yellow-100 text-yellow-800' :
                              req.status === 'Assigned' ? 'bg-blue-100 text-blue-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                              {req.status === 'Open' ? 'Pending' : req.status === 'Assigned' ? 'In Progress' : 'Resolved'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">Request ID: {req.requestId}</p>
                          <p className="text-sm text-gray-500">
                            Submitted: {req.submittedDate}
                            {req.assignedPartnerName && ` • Assigned to: ${req.assignedPartnerName}`}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedRequestForDetails(req);
                            setShowDetailsModal(true);
                          }}
                          className="text-[#1E71B8] hover:text-blue-700 text-sm font-medium"
                        >
                          View Details
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                      You haven't submitted any support requests yet.
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <p className="text-sm text-gray-500 text-center">
                    Need immediate assistance? Contact the support hotline: <strong>+27 11 234 5678</strong>
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'request-academic':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Request Academic Support</h1>
                  <p className="text-gray-600">Get help with your coursework, assignments, and study challenges.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('support')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Support Center
                </button>
              </div>

              {/* Request Form */}
              <div className="max-w-2xl mx-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRequestSubmit('Academic Support Request', 'Academic help requested.');
                  }}
                  className="bg-white rounded-lg p-8 border border-gray-200 space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      What type of academic support do you need?
                    </label>
                    <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent">
                      <option>Tutoring for specific subject</option>
                      <option>Assignment help</option>
                      <option>Study skills coaching</option>
                      <option>Exam preparation</option>
                      <option>Research assistance</option>
                      <option>Writing support</option>
                      <option>Math/Statistics help</option>
                      <option>Computer Science support</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Which subject(s) do you need help with?
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {['Computer Programming', 'Data Structures', 'Mathematics for CS', 'Computer Systems', 'Physics for Engineers', 'English Communication'].map((subject) => (
                        <label key={subject} className="flex items-center">
                          <input type="checkbox" className="mr-2" />
                          <span className="text-sm">{subject}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Priority Level
                    </label>
                    <div className="flex gap-4">
                      {['Low', 'Normal', 'High', 'Urgent'].map((level) => (
                        <label key={level} className="flex items-center">
                          <input type="radio" name="priority" className="mr-2" />
                          <span className="text-sm">{level}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Detailed Description
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Please describe what specific help you need. Include details about assignments, concepts you're struggling with, or any deadlines..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Preferred Support Format
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {['One-on-one tutoring', 'Group study session', 'Online support', 'In-person meeting', 'Workshop/seminar', 'Email assistance'].map((format) => (
                        <label key={format} className="flex items-center">
                          <input type="checkbox" className="mr-2" />
                          <span className="text-sm">{format}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full py-3 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1E71B8] hover:bg-[#155c95]'} text-white font-semibold rounded-lg transition-colors`}
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Academic Support Request'}
                    </button>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      You will be notified when a partner organization has been assigned to help you.
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        );
      case 'request-wellness':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Request Wellness Support</h1>
                  <p className="text-gray-600">Get confidential mental health and wellbeing support.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('support')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Support Center
                </button>
              </div>

              {/* Request Form */}
              <div className="max-w-2xl mx-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRequestSubmit('Wellness Support Request', 'Wellness help requested.');
                  }}
                  className="bg-white rounded-lg p-8 border border-gray-200 space-y-6"
                >
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-blue-800">
                      <strong>Confidential:</strong> Your wellness support requests are private and handled by qualified professionals.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      What type of wellness support are you seeking?
                    </label>
                    <div className="space-y-3">
                      {[
                        'Stress management and coping strategies',
                        'Academic pressure and anxiety',
                        'Depression or mood concerns',
                        'Social anxiety or relationship issues',
                        'Sleep problems and fatigue',
                        'Financial stress counseling',
                        'Grief or loss support',
                        'General mental health check-in',
                        'Crisis intervention (immediate help needed)',
                        'Other concerns'
                      ].map((support) => (
                        <label key={support} className="flex items-center">
                          <input type="checkbox" className="mr-3" />
                          <span className="text-sm">{support}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      How urgent is your need for support?
                    </label>
                    <div className="space-y-2">
                      {[
                        'Crisis - I need immediate help',
                        'Urgent - I need help within 24 hours',
                        'High - I need help within a few days',
                        'Moderate - I need help within a week',
                        'Low - I can wait for regular scheduling'
                      ].map((urgency) => (
                        <label key={urgency} className="flex items-center">
                          <input type="radio" name="urgency" className="mr-2" />
                          <span className="text-sm">{urgency}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Preferred Support Method
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {['Individual counseling', 'Group therapy', 'Online/virtual session', 'In-person meeting', 'Phone consultation', 'Text/chat support'].map((method) => (
                        <label key={method} className="flex items-center">
                          <input type="checkbox" className="mr-2" />
                          <span className="text-sm">{method}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Additional Information (Optional)
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Share any additional context that might help us provide better support. This information is completely confidential..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    ></textarea>
                  </div>

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full py-3 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'} text-white font-semibold rounded-lg transition-colors`}
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Wellness Support Request'}
                    </button>
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-600 text-center">
                        <strong>Crisis Support:</strong> If you're in immediate danger, please contact emergency services (10111)
                        or the 24/7 crisis line: <strong>0800 567 567</strong>
                      </p>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        );
      case 'request-technical':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Request Technical Support</h1>
                  <p className="text-gray-600">Get help with technology, software, and IT-related issues.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('support')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Support Center
                </button>
              </div>

              {/* Request Form */}
              <div className="max-w-2xl mx-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRequestSubmit('Technical Support Request', 'Technical help requested.');
                  }}
                  className="bg-white rounded-lg p-8 border border-gray-200 space-y-6"
                >

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      What type of technical issue are you experiencing?
                    </label>
                    <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                      <option>LMS/Blackboard access problems</option>
                      <option>Email setup or issues</option>
                      <option>WiFi/Internet connectivity</option>
                      <option>Software installation help</option>
                      <option>Computer/laptop hardware issues</option>
                      <option>Programming environment setup</option>
                      <option>Online exam technical difficulties</option>
                      <option>Virtual classroom problems</option>
                      <option>File access/storage issues</option>
                      <option>Other technical problem</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Device/Platform Information
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Device Type</label>
                        <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                          <option>Windows Laptop</option>
                          <option>Mac</option>
                          <option>Chromebook</option>
                          <option>iPad/Tablet</option>
                          <option>Android Phone</option>
                          <option>iPhone</option>
                          <option>Desktop PC</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Operating System</label>
                        <input
                          type="text"
                          placeholder="e.g., Windows 11, macOS Monterey"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Priority Level
                    </label>
                    <div className="space-y-2">
                      {[
                        'Critical - Cannot access courses or complete assignments',
                        'High - Significant impact on studies',
                        'Medium - Some disruption to work',
                        'Low - Minor inconvenience'
                      ].map((level) => (
                        <label key={level} className="flex items-center">
                          <input type="radio" name="priority" className="mr-2" />
                          <span className="text-sm">{level}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Detailed Problem Description
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Please describe the technical problem in detail. Include any error messages, what you were trying to do when the problem occurred, and any troubleshooting steps you've already tried..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Preferred Support Method
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {['Remote screen sharing', 'Email instructions', 'Phone call', 'In-person visit', 'Live chat support', 'Video call walkthrough'].map((method) => (
                        <label key={method} className="flex items-center">
                          <input type="checkbox" className="mr-2" />
                          <span className="text-sm">{method}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full py-3 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700'} text-white font-semibold rounded-lg transition-colors`}
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Technical Support Request'}
                    </button>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      Our IT support team will contact you within 24 hours during business days.
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        );
      case 'request-financial':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Request Financial Aid</h1>
                  <p className="text-gray-600">Get assistance with fees, funding, and financial planning support.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('support')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Support Center
                </button>
              </div>

              {/* Request Form */}
              <div className="max-w-2xl mx-auto">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRequestSubmit('Financial Aid Request', 'Financial help requested.');
                  }}
                  className="bg-white rounded-lg p-8 border border-gray-200 space-y-6"
                >

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      What type of financial assistance do you need?
                    </label>
                    <div className="space-y-3">
                      {[
                        'Tuition fee assistance/payment plan',
                        'Emergency financial aid',
                        'Bursary/scholarship applications',
                        'NSFAS support and queries',
                        'Textbook and learning materials funding',
                        'Accommodation cost assistance',
                        'Meal allowance/food security support',
                        'Transportation costs',
                        'Technology/laptop funding',
                        'Financial literacy counseling',
                        'Other financial need'
                      ].map((type) => (
                        <label key={type} className="flex items-center">
                          <input type="checkbox" className="mr-3" />
                          <span className="text-sm">{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Current Financial Status
                    </label>
                    <div className="space-y-2">
                      {[
                        'Receiving NSFAS funding',
                        'Have partial funding/bursary',
                        'Self-funded/family supported',
                        'No current funding source',
                        'Prefer not to disclose'
                      ].map((status) => (
                        <label key={status} className="flex items-center">
                          <input type="radio" name="financial-status" className="mr-2" />
                          <span className="text-sm">{status}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Urgency Level
                    </label>
                    <div className="space-y-2">
                      {[
                        'Critical - Risk of academic exclusion',
                        'High - Payment due within 2 weeks',
                        'Medium - Need assistance within a month',
                        'Low - Planning for future semesters'
                      ].map((urgency) => (
                        <label key={urgency} className="flex items-center">
                          <input type="radio" name="urgency" className="mr-2" />
                          <span className="text-sm">{urgency}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Approximate Amount Needed (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">R</span>
                      <input
                        type="number"
                        placeholder="0.00"
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Detailed Explanation
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Please explain your financial situation and specific needs. Include details about deadlines, payment schedules, or any documentation you can provide..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Supporting Documentation (if available)
                    </label>
                    <div className="space-y-2">
                      {[
                        'Income/financial statements',
                        'Fee account statement',
                        'NSFAS correspondence',
                        'Medical certificates (if applicable)',
                        'Other supporting documents'
                      ].map((doc) => (
                        <label key={doc} className="flex items-center">
                          <input type="checkbox" className="mr-2" />
                          <span className="text-sm">{doc} - I can provide this</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full py-3 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700'} text-white font-semibold rounded-lg transition-colors`}
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Financial Aid Request'}
                    </button>
                    <div className="mt-4 p-4 bg-orange-50 rounded-lg">
                      <p className="text-xs text-orange-800">
                        <strong>Note:</strong> Financial aid requests are reviewed confidentially.
                        You may be contacted for additional documentation or to schedule a consultation.
                      </p>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        );

      case 'settings':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <StudentSettingsPage />
          </div>
        );
      case 'submit-marks':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header case 'settings*/}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Submit Academic Marks</h1>
                  <p className="text-gray-600">Record your test scores, assignments, and semester marks.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('grades')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Results
                </button>
              </div>

              {/* Submit Form */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* Mark Submission Form */}
                <div className="bg-white rounded-lg p-6 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">Add New Mark</h3>

                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Course/Subject</label>
                      <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent">
                        <option>Computer Programming</option>
                        <option>Data Structures</option>
                        <option>Mathematics for CS</option>
                        <option>Computer Systems</option>
                        <option>Physics for Engineers</option>
                        <option>English Communication</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Assessment Type</label>
                      <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent">
                        <option>Test</option>
                        <option>Assignment</option>
                        <option>Quiz</option>
                        <option>Mid-term Exam</option>
                        <option>Final Exam</option>
                        <option>Project</option>
                        <option>Lab Report</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Percentage Achieved</label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="85"
                            className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                          />
                          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Weight Towards Final Grade</label>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="15"
                            className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                          />
                          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                      <input
                        type="date"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Semester</label>
                      <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent">
                        <option>Semester 1, 2026</option>
                        <option>Semester 2, 2025</option>
                        <option>Semester 1, 2025</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label>
                      <textarea
                        rows={3}
                        placeholder="Add any additional notes about this assessment..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-[#1E71B8] text-white font-semibold rounded-lg hover:bg-[#155c95] transition-colors"
                    >
                      Submit Mark
                    </button>
                  </form>
                </div>

                {/* Recent Submissions */}
                <div className="bg-white rounded-lg p-6 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Submissions</h3>

                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900">Data Structures - Test 1</h4>
                        <span className="text-sm text-gray-500">Jan 10, 2026</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-sm text-gray-600">Percentage: <span className="font-semibold">42%</span></p>
                        <p className="text-sm text-gray-600">Weight: <span className="font-semibold">20%</span></p>
                      </div>
                      <span className="inline-block px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded">Needs Improvement</span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900">English Communication - Essay</h4>
                        <span className="text-sm text-gray-500">Jan 8, 2026</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-sm text-gray-600">Percentage: <span className="font-semibold">72%</span></p>
                        <p className="text-sm text-gray-600">Weight: <span className="font-semibold">25%</span></p>
                      </div>
                      <span className="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">Good Performance</span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900">Physics - Lab Report</h4>
                        <span className="text-sm text-gray-500">Jan 5, 2026</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-sm text-gray-600">Percentage: <span className="font-semibold">58%</span></p>
                        <p className="text-sm text-gray-600">Weight: <span className="font-semibold">15%</span></p>
                      </div>
                      <span className="inline-block px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">Average</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'wellness-survey':
        return (
          <div className="min-h-screen bg-gray-50 pt-16 pl-64">
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Student Wellness Survey</h1>
                  <p className="text-gray-600">Help us understand your wellbeing and academic experience.</p>
                </div>
                <button
                  onClick={() => setCurrentPage('grades')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
                >
                  ← Back to Results
                </button>
              </div>

              {/* Survey Form */}
              <div className="max-w-7xl mx-auto flex gap-8">
                {/* Main Survey Form */}
                <div className="flex-1">
                  <form className="bg-white rounded-lg p-6 border border-gray-200 space-y-8">

                    {/* Academic Stress Section */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Academic Stress & Workload</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            How would you rate your current stress level related to academics?
                          </label>
                          <div className="flex flex-wrap gap-3">
                            {['Very Low', 'Low', 'Moderate', 'High', 'Very High'].map((level) => (
                              <label key={level} className="flex items-center">
                                <input
                                  type="radio"
                                  name="stress-level"
                                  value={level}
                                  onChange={(e) => handleWellnessResponse('stress-level', e.target.value)}
                                  className="mr-2"
                                />
                                <span className="text-sm">{level}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            How many hours per week do you spend studying outside of class?
                          </label>
                          <select
                            className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8]"
                            onChange={(e) => handleWellnessResponse('study-hours', e.target.value)}
                          >
                            <option value="">Select study hours...</option>
                            <option value="Less than 5 hours">Less than 5 hours</option>
                            <option value="5-10 hours">5-10 hours</option>
                            <option value="10-20 hours">10-20 hours</option>
                            <option value="20-30 hours">20-30 hours</option>
                            <option value="More than 30 hours">More than 30 hours</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Which subjects are causing you the most difficulty? (Check all that apply)
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            {['Computer Programming', 'Data Structures', 'Mathematics for CS', 'Computer Systems', 'Physics for Engineers', 'English Communication'].map((subject) => (
                              <label key={subject} className="flex items-center">
                                <input type="checkbox" className="mr-2" />
                                <span className="text-sm">{subject}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Mental Health Section */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Mental Health & Wellbeing</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Over the past two weeks, how often have you felt down, depressed, or hopeless?
                          </label>
                          <div className="flex flex-wrap gap-3">
                            {['Not at all', 'Several days', 'More than half the days', 'Nearly every day'].map((freq) => (
                              <label key={freq} className="flex items-center">
                                <input
                                  type="radio"
                                  name="depression"
                                  value={freq}
                                  onChange={(e) => handleWellnessResponse('depression', e.target.value)}
                                  className="mr-2"
                                />
                                <span className="text-sm">{freq}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            How would you rate your sleep quality?
                          </label>
                          <div className="flex flex-wrap gap-3">
                            {['Excellent', 'Good', 'Fair', 'Poor', 'Very Poor'].map((quality) => (
                              <label key={quality} className="flex items-center">
                                <input
                                  type="radio"
                                  name="sleep-quality"
                                  value={quality}
                                  onChange={(e) => handleWellnessResponse('sleep-quality', e.target.value)}
                                  className="mr-2"
                                />
                                <span className="text-sm">{quality}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            On average, how many hours of sleep do you get per night?
                          </label>
                          <select
                            className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8]"
                            onChange={(e) => handleWellnessResponse('sleep-hours', e.target.value)}
                          >
                            <option value="">Select sleep hours...</option>
                            <option value="Less than 4 hours">Less than 4 hours</option>
                            <option value="4-5 hours">4-5 hours</option>
                            <option value="6-7 hours">6-7 hours</option>
                            <option value="8-9 hours">8-9 hours</option>
                            <option value="More than 9 hours">More than 9 hours</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Social Support Section */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Social Support & Resources</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Do you feel you have adequate support from family and friends?
                          </label>
                          <div className="flex flex-wrap gap-3">
                            {['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'].map((level) => (
                              <label key={level} className="flex items-center">
                                <input
                                  type="radio"
                                  name="social-support"
                                  value={level}
                                  onChange={(e) => handleWellnessResponse('social-support', e.target.value)}
                                  className="mr-2"
                                />
                                <span className="text-sm">{level}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Are you aware of the mental health resources available at your university?
                          </label>
                          <div className="flex gap-6">
                            <label className="flex items-center">
                              <input type="radio" name="awareness" className="mr-2" />
                              <span className="text-sm">Yes</span>
                            </label>
                            <label className="flex items-center">
                              <input type="radio" name="awareness" className="mr-2" />
                              <span className="text-sm">No</span>
                            </label>
                            <label className="flex items-center">
                              <input type="radio" name="awareness" className="mr-2" />
                              <span className="text-sm">Somewhat</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            What type of support would be most helpful to you? (Check all that apply)
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              'Academic tutoring',
                              'Study groups',
                              'Mental health counseling',
                              'Time management coaching',
                              'Financial assistance',
                              'Career guidance',
                              'Peer mentoring',
                              'Stress management workshops'
                            ].map((support) => (
                              <label key={support} className="flex items-center">
                                <input type="checkbox" className="mr-2" />
                                <span className="text-sm">{support}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Additional Comments */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Comments</h3>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Is there anything else you'd like to share about your academic or personal wellbeing?
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Please share any additional thoughts, concerns, or suggestions..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1E71B8] focus:border-transparent"
                        ></textarea>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-6">
                      <button
                        type="submit"
                        className="w-full py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Submit Wellness Survey
                      </button>
                      <p className="text-xs text-gray-500 mt-2 text-center">
                        Your responses are confidential and will be used to improve student support services.
                      </p>
                    </div>
                  </form>
                </div>

                {/* Wellness Assessment Panel */}
                <div className="w-80 flex-shrink-0">
                  {wellnessAssessment && (
                    <div className="bg-white rounded-lg p-6 border border-gray-200 sticky top-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Wellness Assessment</h3>

                      {/* Risk Level Indicator */}
                      <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">Risk Level:</span>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${wellnessAssessment.riskLevel === 'Critical' ? 'bg-red-100 text-red-800' :
                            wellnessAssessment.riskLevel === 'High' ? 'bg-orange-100 text-orange-800' :
                              wellnessAssessment.riskLevel === 'Moderate' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                            }`}>
                            {wellnessAssessment.riskLevel}
                          </span>
                        </div>

                        {/* Score Bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                          <div
                            className={`h-2 rounded-full ${wellnessAssessment.riskLevel === 'Critical' ? 'bg-red-500' :
                              wellnessAssessment.riskLevel === 'High' ? 'bg-orange-500' :
                                wellnessAssessment.riskLevel === 'Moderate' ? 'bg-yellow-500' :
                                  'bg-green-500'
                              }`}
                            style={{ width: `${Math.min(wellnessAssessment.score, 100)}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500">Assessment Score: {wellnessAssessment.score}/100</p>
                      </div>

                      {/* Recommendation */}
                      <div className="mb-6">
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Recommendation:</h4>
                        <p className="text-sm text-gray-600 leading-relaxed">{wellnessAssessment.recommendation}</p>
                      </div>

                      {/* Support Action */}
                      {wellnessAssessment.needsSupport && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                            <div>
                              <p className="text-sm font-medium text-blue-900 mb-2">Wellness Support Recommended</p>
                              <p className="text-xs text-blue-700 mb-3">Based on your responses, our system suggests connecting with wellness resources.</p>
                              <button
                                onClick={() => setCurrentPage('request-wellness')}
                                className="w-full py-2 px-3 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                              >
                                Request Wellness Support
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Positive Message for Low Risk */}
                      {!wellnessAssessment.needsSupport && (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                            <div>
                              <p className="text-sm font-medium text-green-900 mb-1">Positive Wellness Indicators</p>
                              <p className="text-xs text-green-700">Your responses suggest healthy coping and good overall wellbeing. Keep up the great work!</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Assessment Note */}
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <p className="text-xs text-gray-500">
                          <strong>Note:</strong> This assessment is for informational purposes and is not a substitute for professional medical advice.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Instructions when no assessment yet */}
                  {!wellnessAssessment && (
                    <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Wellness Assessment</h3>
                      <p className="text-sm text-gray-600 mb-4">Answer the key questions to receive a personalized wellness assessment and recommendations.</p>
                      <div className="space-y-2">
                        <div className="flex items-center text-xs text-gray-500">
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2"></div>
                          Academic stress level
                        </div>
                        <div className="flex items-center text-xs text-gray-500">
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2"></div>
                          Mental health indicators
                        </div>
                        <div className="flex items-center text-xs text-gray-500">
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2"></div>
                          Sleep quality & duration
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return <StudentDashboardPage />;
    }
  };

  // Show loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#1E71B8] flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-lg font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login page if not logged in
  if (!isLoggedIn || !currentStudent) {
    return <StudentLoginPage onLogin={(email) => handleLogin(email)} />;
  }

  // Show main student dashboard
  return (
    <div className="min-h-screen bg-gray-50">
      <StudentSidebar
        activePage={currentPage}
        onNavigate={handleNavigation}
        studentName={currentStudent.name}
        badges={{
          messages: allMessages.filter(m => !m.isRead && m.sender !== 'student' && m.studentId === currentStudent.id).length
        }}
      />
      <StudentHeader
        studentName={currentStudent.name}
        currentUserId={currentStudent.id}
        onNavigate={handleNotificationNavigate}
        onLogout={handleLogout}
      />
      {renderCurrentPage()}

      {/* Request Details Modal */}
      {showDetailsModal && selectedRequestForDetails && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedRequestForDetails.category}</h3>
                <p className="text-xs text-gray-500 font-medium mt-1">Request ID: #{selectedRequestForDetails.requestId}</p>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-gray-200 rounded-lg text-gray-400 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Description</label>
                <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
                  {selectedRequestForDetails.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Status</label>
                  <p className="text-sm font-bold text-blue-600 capitalize">{selectedRequestForDetails.status}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Priority</label>
                  <p className="text-sm font-bold text-gray-700">{selectedRequestForDetails.tag}</p>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Support Provider</label>
                {selectedRequestForDetails.assignedPartnerName ? (
                  <div className="flex items-center gap-3 p-3 border border-blue-100 bg-blue-50/50 rounded-xl">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                      {selectedRequestForDetails.assignedPartnerName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{selectedRequestForDetails.assignedPartnerName}</p>
                      <button
                        onClick={() => {
                          const partner = getGlobalPartners().find(p => p.name === selectedRequestForDetails.assignedPartnerName);
                          if (partner) {
                            navigateToMessages(partner.id, 'partner');
                            setShowDetailsModal(false);
                          }
                        }}
                        className="text-xs text-blue-600 font-bold hover:underline"
                      >
                        Send Message
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">No partner assigned yet. Our coordinator is reviewing your request.</p>
                )}
              </div>
            </div>
            <div className="p-6 bg-gray-50 border-t border-gray-100">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="w-full py-3 bg-white border border-gray-200 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-all active:scale-95"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentApp;