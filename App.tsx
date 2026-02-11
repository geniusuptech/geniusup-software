import React, { Suspense, lazy, useEffect, useState } from 'react'; // Force HMR update
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

// Lazy load page components for better code splitting
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
const StudentsPage = lazy(() => import('./pages/StudentsPage').then(module => ({ default: module.StudentsPage })));
const PartnersPage = lazy(() => import('./pages/PartnersPage').then(module => ({ default: module.PartnersPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(module => ({ default: module.ReportsPage })));
const SupportPage = lazy(() => import('./pages/SupportPage').then(module => ({ default: module.SupportPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(module => ({ default: module.LoginPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(module => ({ default: module.SettingsPage })));
const CoordinatorMessagesPage = lazy(() => import('./pages/CoordinatorMessagesPage').then(module => ({ default: module.CoordinatorMessagesPage }))); // New import
const FinancialsPage = lazy(() => import('./pages/FinancialsPage')); // New import

// Lazy load dashboard apps
const StudentApp = lazy(() => import('./student-dashboard/StudentApp').then(module => ({ default: module.StudentApp })));
const PartnerApp = lazy(() => import('./partner-dashboard/PartnerApp').then(module => ({ default: module.PartnerApp })));

// Hook and State Imports
import { useSync } from './useSync';
import { MOCK_LOGS, MOCK_REQUESTS } from './data';
import {
  getGlobalLogs, subscribeToLogs, updateGlobalLogs, SupportLog,
  getGlobalRequests, subscribeToRequests, updateGlobalRequests, SupportRequest,
  getGlobalStudents, subscribeToStudents, updateGlobalStudents, Student,
  getGlobalPartners, subscribeToPartners, updateGlobalPartners, Partner,
  initializeGlobalStateForCoordinator, clearGlobalState, subscribeToMessages, updateGlobalMessages, getGlobalMessages, Message,
  SelectedRecipientState, updateGlobalSelectedRecipient, subscribeToSelectedRecipient, updateGlobalTyping,
  updateGlobalCoordinatorStatus, addNotification, subscribeToNotifications, getGlobalNotifications, markNotificationsByLinkRead,
  Attachment
} from './utils/globalState';
import { SyncEnvelope } from './types'; // Import SyncEnvelope


// Loading spinner component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen bg-[#F9FAFB]">
    <div className="flex flex-col items-center space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <p className="text-gray-600 font-medium">Loading...</p>
    </div>
  </div>
);

type PageID = 'login' | 'dashboard' | 'students' | 'tutors' | 'reports' | 'support' | 'settings' | 'messages' | 'financials'; // Added 'messages' and 'financials'
type DashboardType = 'coordinator' | 'student' | 'partner';

function App() {
  // --- 1. STATE MANAGEMENT ---
  const [activePage, setActivePage] = useState<PageID>('login');
  const [dashboardType, setDashboardType] = useState<DashboardType>('coordinator');
  const [showDashboardSelector, setShowDashboardSelector] = useState(true);

  // Local state that stays in sync across tabs
  const [globalLogsState, setGlobalLogsState] = useState(getGlobalLogs()); // Using getGlobalLogs
  const [globalRequestsState, setGlobalRequestsState] = useState(getGlobalRequests()); // Using getGlobalRequests
  const [globalPartnersState, setGlobalPartnersState] = useState(getGlobalPartners());
  const [allMessages, setAllMessages] = useState(getGlobalMessages()); // New state for messages
  const [selectedRecipientForMessages, setSelectedRecipientForMessages] = useState<SelectedRecipientState | null>(null);
  const [notifications, setNotifications] = useState(getGlobalNotifications());

  // Effects to subscribe to global state changes
  useEffect(() => {
    const unsubscribeLogs = subscribeToLogs((updatedLogs) => setGlobalLogsState(updatedLogs));
    const unsubscribeRequests = subscribeToRequests((updatedRequests) => setGlobalRequestsState(updatedRequests));
    const unsubscribePartners = subscribeToPartners((updatedPartners) => setGlobalPartnersState(updatedPartners));
    const unsubscribeMessages = subscribeToMessages((updatedMessages) => setAllMessages(updatedMessages)); // New subscription for messages
    const unsubscribeSelectedRecipient = subscribeToSelectedRecipient((selected) => setSelectedRecipientForMessages(selected));

    const unsubscribeNotifications = subscribeToNotifications((updated) => setNotifications(updated));
    return () => {
      unsubscribeLogs();
      unsubscribeRequests();
      unsubscribePartners();
      unsubscribeMessages();
      unsubscribeSelectedRecipient();
      unsubscribeNotifications();
    };
  }, []);

  // Navigation listener for Coordinator
  useEffect(() => {
    if (dashboardType === 'coordinator' && selectedRecipientForMessages && selectedRecipientForMessages.recipientId) {
      setActivePage('messages');
    }
  }, [selectedRecipientForMessages, dashboardType]);

  // Clear notifications when navigating to related pages
  useEffect(() => {
    if (activePage === 'financials') markNotificationsByLinkRead('financials');
    if (activePage === 'messages') markNotificationsByLinkRead('messages');
    if (activePage === 'support') markNotificationsByLinkRead('support');
  }, [activePage]);

  // --- 2. SYNC LOGIC ---
  // The Coordinator uses 'admin-1' as their unique ID
  const { broadcast, sendDirect } = useSync('coordinator', 'admin-1', (envelope: SyncEnvelope) => {
    if (envelope.type === 'TYPING') {
      updateGlobalTyping(envelope.from, envelope.data.isTyping);
    }
    if (envelope.type === 'UPDATE_LOGS') {
      updateGlobalLogs(envelope.data); // Update global state
    }
    if (envelope.type === 'PARTNER_STATUS') {
      const { partnerId, status } = envelope.data;
      updateGlobalPartners(prev => prev.map(p => p.id === partnerId ? { ...p, status } : p));
      addNotification({
        type: 'status',
        title: 'Partner Status Update',
        message: `Partner ${partnerId} is now ${status}`,
        link: '/partners',
        targetRole: 'coordinator'
      });
    }
    if (envelope.type === 'COORDINATOR_STATUS') {
      updateGlobalCoordinatorStatus(envelope.data);
    }
    if (envelope.type === 'UPDATE_REQUESTS') {
      const oldRequests = getGlobalRequests();
      const newRequests = envelope.data;

      // Only detection notifications if we are the Coordinator
      // Students and Partners now handle their own in StudentApp/PartnerApp
      if (dashboardType === 'coordinator') {
        newRequests.forEach((req: any) => {
          const oldReq = oldRequests.find(r => r.id === req.id);

          // 1. New Request
          if (!oldReq) {
            const lastNotifTime = parseInt(sessionStorage.getItem(`notif_new_${req.id}`) || '0');
            if (Date.now() - lastNotifTime > 2000) {
              sessionStorage.setItem(`notif_new_${req.id}`, Date.now().toString());
              addNotification({
                type: 'request',
                title: 'New Support Request',
                message: `**${req.user.name}** has submitted a new support request: "${req.category}"`,
                link: '/support',
                targetRole: 'coordinator'
              });
            }
          } else {
            // 2. Completed
            if (req.status === 'Completed' && oldReq.status !== 'Completed') {
              const lastNotifTime = parseInt(sessionStorage.getItem(`notif_complete_${req.id}`) || '0');
              if (Date.now() - lastNotifTime > 2000) {
                sessionStorage.setItem(`notif_complete_${req.id}`, Date.now().toString());
                addNotification({
                  type: 'status',
                  title: 'Assignment Completed',
                  message: `${req.assignedPartnerName || 'Partner'} has marked the assignment for student **${req.user.name}** as completed.`,
                  link: '/support',
                  targetRole: 'coordinator'
                });
              }
            }

            // 3. Accepted (For Coordinator view)
            if ((req.status as any) === 'Active' && (oldReq.status as any) !== 'Active') {
              const lastNotifTime = parseInt(sessionStorage.getItem(`notif_accept_${req.id}`) || '0');
              if (Date.now() - lastNotifTime > 2000) {
                sessionStorage.setItem(`notif_accept_${req.id}`, Date.now().toString());
                addNotification({
                  type: 'status',
                  title: 'Assignment Accepted',
                  message: `${req.assignedPartnerName || 'Partner'} has accepted the assignment for **${req.user.name}**.`,
                  link: '/support',
                  targetRole: 'coordinator'
                });
              }
            }
          }
        });

        // ONLY update global state if we are the coordinator
        // Otherwise, the sub-app (PartnerApp/StudentApp) will handle it
        updateGlobalRequests(newRequests);
      }
    }
    if (envelope.type === 'DIRECT_CHAT' || envelope.type === 'CHAT_MONITOR') {
      const incomingMessage: Message = {
        id: envelope.data.id || Date.now(),
        sender: (envelope.senderRole || 'student') as any,
        text: envelope.data.text,
        time: envelope.data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        studentId: envelope.data.studentId || (envelope.senderRole === 'student' ? envelope.from : (envelope.targetId?.startsWith('s') ? envelope.targetId : undefined)),
        partnerId: envelope.data.partnerId || (envelope.senderRole === 'partner' ? envelope.from : (envelope.targetId?.startsWith('p') ? envelope.targetId : undefined)),
        coordinatorId: envelope.data.coordinatorId || (envelope.senderRole === 'coordinator' ? envelope.from : (envelope.targetId?.startsWith('admin') ? envelope.targetId : undefined)),
        attachment: envelope.data.attachment
      };

      if (!incomingMessage.studentId && envelope.targetId?.startsWith('s')) incomingMessage.studentId = envelope.targetId;
      if (!incomingMessage.partnerId && envelope.targetId?.startsWith('p')) incomingMessage.partnerId = envelope.targetId;

      const currentMessages = getGlobalMessages();
      if (!currentMessages.some(m => m.id === incomingMessage.id)) {
        updateGlobalMessages([...currentMessages, incomingMessage]);

        // Notification Logic for Coordinator
        const isPartnerStudentChat = incomingMessage.partnerId && incomingMessage.studentId;
        const isDirectToCoordinator = incomingMessage.coordinatorId && envelope.senderRole !== 'coordinator';

        if (isPartnerStudentChat && !incomingMessage.coordinatorId) {
          // Metadata alert for Partner-Student interactions
          const senderRole = envelope.senderRole || 'student';
          const senderName = senderRole === 'partner' ? 'Partner' : 'Student';
          const linkId = senderRole === 'partner' ? incomingMessage.partnerId : incomingMessage.studentId;

          addNotification({
            type: 'message',
            title: 'Partner-Student Contact',
            message: `${senderName} made contact`,
            link: `/messages?id=${linkId}&type=${senderRole}`,
            targetRole: 'coordinator'
          });
        } else if (isDirectToCoordinator) {
          // Direct message notification
          const senderRole = envelope.senderRole || 'student';
          const senderName = senderRole === 'partner' ? 'Partner' : 'Student';
          const linkId = senderRole === 'partner' ? incomingMessage.partnerId : incomingMessage.studentId;

          addNotification({
            type: 'message',
            title: 'New Message',
            message: `New message from ${senderName}`,
            link: `/messages?id=${linkId}&type=${senderRole}`,
            targetRole: 'coordinator'
          });
        }
      }
    }
  });

  // Function to sync current state to other open tabs
  const handleSync = () => {
    // These broadcasts are handled by updating global state directly now.
    // broadcast('UPDATE_LOGS', globalLogs);
    // broadcast('UPDATE_REQUESTS', globalRequests);
  };

  // Function for Coordinator to send targeted instructions
  const assignToPartner = (studentData: any, partnerId: string) => {
    sendDirect('PRIVATE_ASSIGNMENT', studentData, partnerId);
  };

  const handleSendMessage = (text: string, recipientId: string, recipientType: 'student' | 'partner' | 'coordinator', attachment?: Attachment) => {
    if (!recipientId || (!text.trim() && !attachment)) return;
    const messageData = {
      id: Date.now(),
      sender: 'coordinator' as 'coordinator' | 'partner' | 'student',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      studentId: recipientType === 'student' ? recipientId : undefined,
      partnerId: recipientType === 'partner' ? recipientId : undefined,
      coordinatorId: recipientType === 'coordinator' ? recipientId : 'admin-1', // Assuming coordinator can message self or specific coord
      attachment
    };

    if (recipientType === 'student' || recipientType === 'partner') {
      sendDirect('DIRECT_CHAT', messageData, recipientId);
    }
    // Always update global messages for the coordinator's view
    updateGlobalMessages([...getGlobalMessages(), messageData]);
  };

  const handleDeleteMessage = (messageId: number) => {
    const updatedMessages = getGlobalMessages().filter(msg => msg.id !== messageId);
    updateGlobalMessages(updatedMessages);
  };

  const handleTyping = (isTyping: boolean, recipientId: string) => {
    sendDirect('TYPING', { isTyping }, recipientId);
  };

  // Function to navigate to messages with a pre-selected recipient
  const navigateToMessages = (recipientId: string, recipientType: 'student' | 'partner') => {
    updateGlobalSelectedRecipient({ recipientId, recipientType });
    setActivePage('messages');
  };

  // --- 3. DASHBOARD SWITCHING LOGIC ---
  if (dashboardType === 'student' && !showDashboardSelector) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <StudentApp />
      </Suspense>
    );
  }

  if (dashboardType === 'partner' && !showDashboardSelector) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <PartnerApp />
      </Suspense>
    );
  }

  // Calculate unread messages for Coordinator
  const unreadMessagesCount = allMessages.filter(m => {
    if (m.isRead || m.sender === 'coordinator') return false;
    // Exclude private Partner-Student chats where Coordinator is not explicitly included
    if (m.partnerId && m.studentId && !m.coordinatorId) return false;
    return true;
  }).length;

  // --- 4. RENDER ---
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">

      {(activePage === 'login' && showDashboardSelector) ? (
        <main className="flex-1">
          <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
            <div className="relative z-10 w-full max-w-5xl mx-auto">

              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-white mb-6">Welcome to GeniusUp</h1>
                <p className="text-blue-100 mb-8">Select your dashboard type to continue</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  {/* Coordinator Dashboard */}
                  <button
                    onClick={() => setDashboardType('coordinator')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${dashboardType === 'coordinator'
                      ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                      : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                      }`}
                  >
                    <div className="text-3xl mb-4">📊</div>
                    <h3 className="text-xl font-bold mb-2">Coordinator</h3>
                    <p className="text-sm opacity-80">Central management & oversight</p>
                  </button>

                  {/* Partner Dashboard */}
                  <button
                    onClick={() => setDashboardType('partner')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${dashboardType === 'partner'
                      ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                      : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                      }`}
                  >
                    <div className="text-3xl mb-4">🤝</div>
                    <h3 className="text-xl font-bold mb-2">Partner</h3>
                    <p className="text-sm opacity-80">Wellness & Tutoring providers</p>
                  </button>

                  {/* Student Dashboard */}
                  <button
                    onClick={() => setDashboardType('student')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${dashboardType === 'student'
                      ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                      : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                      }`}
                  >
                    <div className="text-3xl mb-4">🎓</div>
                    <h3 className="text-xl font-bold mb-2">Student</h3>
                    <p className="text-sm opacity-80">Access courses & support</p>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setShowDashboardSelector(false);
                    if (dashboardType === 'coordinator') {
                      setActivePage('login');
                    }
                  }}
                  className="mt-8 px-8 py-3 bg-white text-[#1E71B8] font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-lg capitalize"
                >
                  Continue to {dashboardType} Dashboard
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (activePage === 'login' && !showDashboardSelector && dashboardType === 'coordinator') ? (
        <main className="flex-1">
          <Suspense fallback={<LoadingSpinner />}>
            <LoginPage onLogin={() => {
              initializeGlobalStateForCoordinator(); // Initialize for coordinator
              setActivePage('dashboard');
            }} />
          </Suspense>
        </main>
      ) : (
        <>
          <Sidebar
            activePage={activePage}
            onNavigate={(page: PageID) => setActivePage(page)}
            navigateToMessages={navigateToMessages} // New prop
            onLogout={() => {
              setActivePage('login');
              setShowDashboardSelector(true);
              setDashboardType('coordinator');
            }}
            badges={{
              messages: unreadMessagesCount,
              support: activePage === 'support' ? 0 : globalRequestsState.filter(r => r.status === 'Open' || r.status === 'Pending').length,
              financials: notifications.filter(n => !n.isRead && n.targetRole === 'coordinator' && n.link?.includes('financials')).length
            }}
          />

          <div className="flex-1 ml-64 flex flex-col min-h-screen">
            <Header
              onNavigateToLogin={() => {
                setActivePage('login');
                setShowDashboardSelector(true);
                setDashboardType('coordinator');
              }}
              broadcast={broadcast}
            />

            <main className="flex-1 overflow-y-auto">
              <Suspense fallback={<LoadingSpinner />}>
                {activePage === 'dashboard' && <DashboardPage navigateToMessages={navigateToMessages} broadcast={broadcast} />}
                {activePage === 'students' && <StudentsPage navigateToMessages={navigateToMessages} broadcast={broadcast} />}
                {activePage === 'tutors' && <PartnersPage />}
                {activePage === 'reports' && <ReportsPage />}
                {activePage === 'support' && <SupportPage broadcast={broadcast} />}
                {activePage === 'financials' && <FinancialsPage navigateToMessages={navigateToMessages} />}
                {activePage === 'settings' && <SettingsPage />}
                {activePage === 'messages' && <CoordinatorMessagesPage allMessages={allMessages} onSendMessage={handleSendMessage} onDeleteMessage={handleDeleteMessage} onTyping={handleTyping} />}
              </Suspense>
            </main>
          </div>
        </>
      )}
    </div>
  );
}

export default App;