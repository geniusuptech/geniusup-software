import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  LayoutDashboard,
  Users,
  FileEdit,
  FileText,
  Settings as SettingsIcon,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  PlusCircle,
  Circle,
  MessageSquare,
  Shield,
  User,
  Globe,
  Camera,
  Key,
  Smartphone,
  Download,
  Upload,
  FileCheck,
  MoreVertical,
  CheckCircle2
} from 'lucide-react';

// Pages
import { Dashboard } from './pages/Dashboard';
import { LogSupport } from './pages/LogSupport';
import { Reports } from './pages/Reports';
import { Login } from './pages/Login';
import { Assignments } from './pages/Assignments';
import { Messages } from './pages/PartnerMessagesPage';

// Types and Data
import { ViewState, Partner, SupportRequest, SupportLog, Status, PartnerRateSettings, Student } from '../types';
import { MOCK_PARTNERS } from '../data';
import {
  getGlobalRequests,
  subscribeToRequests,
  updateGlobalRequests,
  getGlobalLogs,
  subscribeToLogs,
  updateGlobalLogs,
  getGlobalStudents,
  subscribeToStudents,
  updateGlobalStudents,
  getGlobalPartnerRateSettings,
  subscribeToPartnerRateSettings,
  updateGlobalPartnerRateSettings,
  initializeGlobalStateForPartner,
  clearGlobalState,
  getGlobalMessages,
  subscribeToMessages,
  updateGlobalMessages,
  updateGlobalTyping, subscribeToCoordinatorStatus, getGlobalCoordinatorStatus, updateGlobalCoordinatorStatus,
  subscribeToStudentStatus, getGlobalStudentStatus, updateGlobalStudentStatus,
  addNotification,
  Message,
  SelectedRecipientState,
  subscribeToSelectedRecipient
} from '../utils/globalState';
import { useSync } from '@/useSync';
import { NotificationPanel } from '../components/common/NotificationPanel';

export function PartnerApp() {
  // --- STATE DECLARATIONS ---
  const [currentUser, setCurrentUser] = useState<Partner | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [coordStatus, setCoordStatus] = useState(getGlobalCoordinatorStatus().status);
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState<SupportRequest[]>(getGlobalRequests()); // Local state, kept in sync with globalRequests
  const [logs, setLogs] = useState<SupportLog[]>(getGlobalLogs()); // Local state, kept in sync with globalLogs
  const [students, setStudents] = useState<Student[]>(getGlobalStudents()); // Local state, kept in sync with globalStudents
  const [partnerRateSettings, setPartnerRateSettings] = useState<PartnerRateSettings>(getGlobalPartnerRateSettings()); // Local state, kept in sync with global
  const [lastSync, setLastSync] = useState<string>(new Date().toISOString());
  const [allMessages, setAllMessages] = useState<any[]>(getGlobalMessages()); // Use global messages

  // Listener for global navigation (e.g. from notifications)
  useEffect(() => {
    const handleSelection = (selected: SelectedRecipientState | null) => {
      if (selected && selected.recipientId) {
        setCurrentView('messages');
      }
    };
    const unsubscribe = subscribeToSelectedRecipient(handleSelection);
    return () => unsubscribe();
  }, []);

  // Subscribe to globalLogs
  useEffect(() => {
    const unsubscribe = subscribeToLogs((updatedLogs) => {
      setLogs(updatedLogs);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to globalRequests
  useEffect(() => {
    const unsubscribe = subscribeToRequests((updatedRequests) => {
      setRequests(updatedRequests);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to globalStudents
  useEffect(() => {
    const unsubscribe = subscribeToStudents((updatedStudents) => {
      setStudents(updatedStudents);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to globalPartnerRateSettings
  useEffect(() => {
    const unsubscribe = subscribeToPartnerRateSettings((updatedSettings) => {
      setPartnerRateSettings(updatedSettings);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to globalMessages
  useEffect(() => {
    const unsubscribe = subscribeToMessages((updatedMessages) => {
      setAllMessages(updatedMessages);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to coordinator status
  useEffect(() => {
    const unsubscribe = subscribeToCoordinatorStatus((s) => {
      setCoordStatus(s.status);
    });
    return () => unsubscribe();
  }, []);

  // --- REFS ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileImageRef = useRef<HTMLInputElement>(null);

  // --- SYNC LOGIC ---
  const { broadcast, sendDirect } = useSync('partner', currentUser?.id || 'partner-default', (envelope) => {
    console.log("Partner received sync:", envelope);

    if (envelope.type === 'TYPING') {
      updateGlobalTyping(envelope.from, envelope.data.isTyping);
    }

    if (envelope.type === 'DIRECT_CHAT' || envelope.type === 'CHAT_MONITOR') {
      const incomingMessage: Message = {
        id: envelope.data.id || Date.now(),
        sender: (envelope.senderRole || 'student') as any,
        text: envelope.data.text,
        time: envelope.data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        studentId: envelope.data.studentId || (envelope.senderRole === 'student' ? envelope.from : (envelope.targetId === 'student' ? envelope.targetId : undefined)),
        partnerId: envelope.data.partnerId || (envelope.targetId?.startsWith('p') ? envelope.targetId : (envelope.senderId?.startsWith('p') ? envelope.senderId : undefined)),
        coordinatorId: envelope.data.coordinatorId || (envelope.senderRole === 'coordinator' ? envelope.from : undefined),
        isRead: false
      };

      // Ensure studentId is fallback correctly if missing
      if (!incomingMessage.studentId && envelope.senderRole === 'student') incomingMessage.studentId = envelope.from;

      // Deduplicate
      const currentMessages = getGlobalMessages();
      if (!currentMessages.some(m => m.id === incomingMessage.id)) {
        updateGlobalMessages([...currentMessages, incomingMessage]);

        // STRICT NOTIFICATION RULE:
        const myPartnerId = currentUser?.id;
        const targetPartnerId = incomingMessage.partnerId;

        if (myPartnerId && targetPartnerId && targetPartnerId === myPartnerId && envelope.senderRole !== 'partner') {
          addNotification({
            type: 'message',
            title: 'New Message',
            message: `New message from ${envelope.senderRole || 'Student'}`,
            link: '/messages',
            targetRole: 'partner'
          });
        }
      }
    }

    if (envelope.type === 'UPDATE_REQUESTS') {
      const oldRequests = getGlobalRequests();
      const newRequests: SupportRequest[] = envelope.data;
      updateGlobalRequests(newRequests);

      // Check for relevant assignments/updates for THIS partner
      if (currentUser?.name) {
        const myOldRequests = oldRequests.filter(r => r.assignedPartnerName === currentUser.name);
        const myNewRequests = newRequests.filter(r => r.assignedPartnerName === currentUser.name);

        // 1. New Assignment
        const newAssignment = myNewRequests.find(nr => !myOldRequests.some(or => or.id === nr.id));
        if (newAssignment) {
          addNotification({
            type: 'request',
            title: 'New Assignment',
            message: `You have been assigned to ${newAssignment.user.name}`,
            link: '/assignments',
            targetRole: 'partner'
          });
        }

        // 2. Status Update on existing assignment
        const updatedAssignment = myNewRequests.find(nr => {
          const old = myOldRequests.find(or => or.id === nr.id);
          return old && old.status !== nr.status;
        });

        if (updatedAssignment) {
          addNotification({
            type: 'request',
            title: 'Assignment Update',
            message: `Request for ${updatedAssignment.user.name} is now ${updatedAssignment.status}`,
            link: '/assignments',
            targetRole: 'partner'
          });
        }
      }
    }
    if (envelope.type === 'COORDINATOR_STATUS') {
      updateGlobalCoordinatorStatus(envelope.data);
      addNotification({
        type: 'status',
        title: 'Coordinator Status Update',
        message: `Student coordinator is now ${envelope.data.status}`,
        link: '/messages',
        targetRole: 'partner'
      });
    }
    if (envelope.type === 'STUDENT_STATUS') {
      updateGlobalStudentStatus(envelope.data);
      addNotification({
        type: 'status',
        title: 'Student Status Update',
        message: `A student is now ${envelope.data.status}`,
        link: '/messages',
        targetRole: 'partner'
      });
    }
    if (envelope.type === 'DIRECT_CHAT') {
      const incomingMessage: Message = {
        id: envelope.data.id || Date.now(),
        sender: (envelope.senderRole || 'student') as any,
        text: envelope.data.text,
        time: envelope.data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        studentId: envelope.data.studentId,
        partnerId: currentUser?.id,
        coordinatorId: envelope.data.coordinatorId,
      };

      const currentMessages = getGlobalMessages();
      if (!currentMessages.some(m => m.id === incomingMessage.id)) {
        updateGlobalMessages([...currentMessages, incomingMessage]);

        // Privacy Rule: Partner should NOT be notified of Coordinator-Student chats
        const isCoordinatorStudentChat = incomingMessage.coordinatorId && incomingMessage.studentId && !incomingMessage.partnerId;
        const isPartnerInvolved = incomingMessage.partnerId === currentUser?.id;

        if (!isCoordinatorStudentChat && isPartnerInvolved) {
          addNotification({
            type: 'message',
            title: 'New Message',
            message: `New message from ${envelope.senderRole || 'user'}`,
            link: '/messages',
            targetRole: 'partner'
          });
        }
      }
    }
  });

  const syncData = (type: string, data: any) => {
    const timestamp = new Date().toISOString();
    //channel.postMessage({ type, data, timestamp }); // This line was commented out, keep it that way
    setLastSync(timestamp);
  };

  // --- HANDLERS ---
  const handleSendMessage = (text: string, recipientId: string, recipientType: 'coordinator' | 'partner' | 'student') => {
    if (!currentUser) return;
    const messageData: any = {
      id: Date.now(),
      sender: 'partner' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      partnerId: currentUser.id,
    };

    if (recipientType === 'student') {
      messageData.studentId = recipientId;
    } else if (recipientType === 'coordinator') {
      messageData.coordinatorId = recipientId;
    }

    sendDirect('DIRECT_CHAT', messageData, recipientId);
    // If sending to student, also monitor for coordinator? Maybe not strictly necessary if strict privacy, but typically coordinators overwrite.
    // However, per requirements "Partner Permissions: Can chat with the Coordinator AND only the Students assigned to them."

    updateGlobalMessages([...getGlobalMessages(), messageData]);
  };

  const handleDeleteMessage = (messageId: number) => {
    const updatedMessages = getGlobalMessages().filter(msg => msg.id !== messageId);
    updateGlobalMessages(updatedMessages);
  };

  const handleTyping = (isTyping: boolean, recipientId: string) => {
    sendDirect('TYPING', { isTyping }, recipientId);
  };


  const handleAddLog = (log: SupportLog) => {
    updateGlobalLogs([log, ...logs]);

    // Broadcast status update to coordinator/system
    broadcast('STATUS_UPDATE', {
      // If requestId is missing on the log object, fallback to a unique ID
      requestId: log.requestId || log.id || 'N/A',
      status: 'Assigned'
    });
  };

  const handleRequestUpdate = (requestId: string, updates: any) => {
    const updatedRequests = requests.map(req =>
      req.requestId === requestId ? { ...req, ...updates } : req
    );
    updateGlobalRequests(updatedRequests);
    syncData('UPDATE_REQUESTS', updatedRequests);
  };

  const updatePartnerStatus = (newStatus: string) => {
    if (currentUser) {
      const updatedUser = { ...currentUser, status: newStatus as Status };
      setCurrentUser(updatedUser);
      setIsStatusMenuOpen(false);
      broadcast('PARTNER_STATUS', { partnerId: currentUser.id, status: newStatus });
    }
  };

  const handleGenerateReport = () => {
    const wb = XLSX.utils.book_new();
    const wsLogs = XLSX.utils.json_to_sheet(logs); // Use local logs state
    XLSX.utils.book_append_sheet(wb, wsLogs, "Support Sessions");

    const wsAssignments = XLSX.utils.json_to_sheet(requests.map(r => ({ // Use local requests state
      ID: r.requestId,
      Student: r.user.name,
      Category: r.category,
      Status: r.status,
      Partner: r.assignedPartnerName
    })));
    XLSX.utils.book_append_sheet(wb, wsAssignments, "Current Assignments");

    XLSX.writeFile(wb, `GeniusUp_Report_${new Date().getTime()}.xlsx`);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      alert(`Processing ${file.name}...`);
      setTimeout(() => {
        alert(`Success: ${file.name} uploaded and attached to your profile.`);
      }, 1000);
    }
  };

  const handleDownloadInvoice = (invoiceId: string) => {
    alert(`Generating PDF for ${invoiceId}...`);
    const element = document.createElement("a");
    const file = new Blob([`Invoice Data for ${invoiceId}`], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${invoiceId}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const simulateCoordinatorAssignment = () => {
    if (!currentUser || getGlobalStudents().length === 0) return; // Use getter and check length
    const randomStudent = getGlobalStudents()[Math.floor(Math.random() * getGlobalStudents().length)]; // Use getter
    const newRequest: SupportRequest = {
      id: `r-new-${Date.now()}`,
      requestId: `REQ-26-${Math.floor(Math.random() * 1000)}`,
      user: {
        name: randomStudent.name,
        details: `${randomStudent.program}, ${randomStudent.year} • ${randomStudent.university}`,
        image: randomStudent.avatar
      },
      category: 'Academic Support Request',
      status: 'Pending',
      description: 'Coordinator has manually assigned this student for immediate assistance.',
      submittedDate: 'Just Now',
      tag: 'New',
      assignedPartnerName: currentUser.name,
      secondaryLabel: 'Assigned'
    };
    updateGlobalRequests([newRequest, ...requests]); // Use updateGlobalRequests
  };

  const filteredRequests = useMemo(() => {
    return requests.filter(req =>
      req.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.requestId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [requests, searchQuery]);

  const navToLogSupport = (studentName: string) => {
    setSelectedStudentName(studentName);
    setCurrentView('log-support');
  };

  const navToMessages = (studentName: string) => {
    setSelectedStudentName(studentName);
    setCurrentView('messages');
  };

  // --- SETTINGS VIEW COMPONENT ---
  const SettingsView = ({ partner, partnerRateSettings, onUpdateRateSettings }: { partner: Partner, partnerRateSettings: PartnerRateSettings, onUpdateRateSettings: (settings: PartnerRateSettings) => void }) => {
    const [activeTab, setActiveTab] = useState('profile');
    const [formData, setFormData] = useState({ name: partner.name, role: partner.role });
    const [saveSuccess, setSaveSuccess] = useState(false);


    const handleSaveProfile = () => {
      if (currentUser) {
        setCurrentUser({ ...currentUser, name: formData.name });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    };


    return (
      <div className="max-w-5xl mx-auto animate-fade-in">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Account Settings</h1>
          <p className="text-gray-500 mt-1">Manage your organization profile, security, and financial documentation.</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="w-full lg:w-64 flex flex-col gap-2">
            <button onClick={() => setActiveTab('profile')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'profile' ? 'bg-[#1E71B8] text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'}`}><User className="w-4 h-4" /> Profile Info</button>
          </aside>

          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all hover:shadow-md">
            <div className="p-8 md:p-10">
              {activeTab === 'profile' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">Organization Profile</h3>
                    <div className="flex items-center gap-8 p-6 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="relative group">
                        <img src={partner.image} alt="Logo" className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-md" />
                        <input type="file" ref={profileImageRef} className="hidden" onChange={handleFileUpload} />
                        <button onClick={() => profileImageRef.current?.click()} className="absolute -bottom-2 -right-2 p-2 bg-white rounded-full shadow-lg border border-gray-100 text-[#1E71B8] hover:text-blue-700"><Camera className="w-4 h-4" /></button>
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-gray-900">{partner.name}</h4>
                        <p className="text-sm text-gray-500">{partner.role}</p>
                        <div className="mt-3 flex gap-2"><span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-bold uppercase rounded">Verified Partner</span></div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Public Display Name</label>
                      <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 focus:bg-white focus:ring-4 focus:ring-[#1E71B8]/10 focus:border-[#1E71B8] outline-none transition-all font-medium text-gray-700" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Partner Role</label>
                      <input type="text" defaultValue={partner.role} disabled className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-100 text-gray-400 cursor-not-allowed font-medium" />
                    </div>
                  </div>
                  <div className="pt-6 border-t border-gray-100 flex justify-end items-center gap-4">
                    {saveSuccess && <span className="text-green-600 text-sm font-bold flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Changes Saved</span>}
                    <button onClick={handleSaveProfile} className="px-8 py-3 bg-[#1E71B8] text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95">Save Profile Updates</button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (!currentUser) return null;
    switch (currentView) {
      case 'dashboard': return <Dashboard partner={currentUser} requests={filteredRequests} logs={logs} />;
      case 'assignments': return (
        <Assignments
          partner={currentUser} requests={filteredRequests}
          onUpdateRequests={(newData) => {
            updateGlobalRequests(newData);
            broadcast('UPDATE_REQUESTS', getGlobalRequests());
          }}
          onLogSession={navToLogSupport}
          onMessage={navToMessages}
        />
      );
      case 'log-support': return <LogSupport preSelectedStudentName={selectedStudentName} partner={currentUser} partnerRateSettings={partnerRateSettings} />;
      case 'reports': return (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div><h2 className="text-xl font-bold">System Reports</h2><p className="text-sm text-gray-500">Export multi-sheet data.</p></div>
            <button onClick={handleGenerateReport} className="flex items-center gap-2 px-6 py-3 bg-[#1E71B8] text-white rounded-xl font-bold hover:bg-blue-700 transition-all"><Download className="w-4 h-4" /> Generate XLSX Report</button>
          </div>
          <Reports partner={currentUser} />
        </div>
      );
      case 'messages': return <Messages partner={currentUser} requests={requests} allMessages={allMessages} onSendMessage={handleSendMessage} onDeleteMessage={handleDeleteMessage} onTyping={handleTyping} />;
      case 'settings': return <SettingsView partner={currentUser} partnerRateSettings={partnerRateSettings} onUpdateRateSettings={updateGlobalPartnerRateSettings} />;
      default: return <Dashboard partner={currentUser} requests={filteredRequests} logs={logs} />;
    }
  };

  if (!currentUser) return <Login onLogin={(partner) => { setCurrentUser(partner); initializeGlobalStateForPartner(partner.id); }} />; // Initialize global state on login

  const getStatusColor = (status: string) => {
    if (status === 'Available') return 'text-green-500 bg-green-50';
    if (status === 'Busy') return 'text-orange-500 bg-orange-50';
    return 'text-gray-500 bg-gray-50';
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex">
      <aside className="w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-20 hidden lg:block">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <img
            src="/logo.png"
            alt="GeniusUp Logo"
            className="h-10 w-auto object-contain"
          />
        </div>
        <nav className="p-4 space-y-1">
          <NavItem icon={LayoutDashboard} label="Dashboard" active={currentView === 'dashboard'} onClick={() => setCurrentView('dashboard')} />
          <div className="relative">
            <NavItem icon={Users} label="Assignments" active={currentView === 'assignments'} onClick={() => setCurrentView('assignments')} />
            {requests.filter(r => r.assignedPartnerName === currentUser?.name && ['Open', 'Pending'].includes(r.status)).length > 0 && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {requests.filter(r => r.assignedPartnerName === currentUser?.name && ['Open', 'Pending'].includes(r.status)).length}
              </span>
            )}
          </div>
          <div className="relative">
            <NavItem icon={MessageSquare} label="Messages" active={currentView === 'messages'} onClick={() => setCurrentView('messages')} />
            {allMessages.filter(m => !m.isRead && m.partnerId === currentUser?.id && m.sender !== 'partner' && (m.studentId || m.coordinatorId)).length > 0 && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {allMessages.filter(m => !m.isRead && m.partnerId === currentUser?.id && m.sender !== 'partner' && (m.studentId || m.coordinatorId)).length}
              </span>
            )}
          </div>
          <div className="pt-6 pb-2"><p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Operations</p></div>
          <NavItem icon={FileEdit} label="Log Support" active={currentView === 'log-support'} onClick={() => setCurrentView('log-support')} />
          <NavItem icon={FileText} label="Financials & Reports" active={currentView === 'reports'} onClick={() => setCurrentView('reports')} />
          <div className="pt-6 pb-2"><p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Account</p></div>
          <NavItem icon={SettingsIcon} label="Settings" active={currentView === 'settings'} onClick={() => setCurrentView('settings')} />
          <button onClick={() => { clearGlobalState(); setCurrentUser(null); }} className="w-full flex items-center px-4 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 mt-12 transition-all"><LogOut className="w-5 h-5 mr-3" /> Sign Out</button>
        </nav>
      </aside>

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10 px-8 flex justify-end items-center gap-6">
          <div className="flex items-center gap-6">
            <NotificationPanel role="partner" />
            <div className="h-8 w-px bg-gray-100" />

            {/* Coordinator Status Indicator */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase border border-gray-100/50 bg-gray-50/50`}>
              <Circle className={`w-2 h-2 fill-current ${coordStatus === 'Available' ? 'text-green-500' : coordStatus === 'Busy' ? 'text-orange-500' : 'text-gray-300'}`} />
              <span className="text-gray-400">COORDINATOR:</span>
              <span className={coordStatus === 'Available' ? 'text-green-600' : coordStatus === 'Busy' ? 'text-orange-600' : 'text-gray-500'}>{coordStatus}</span>
            </div>

            <div className="h-8 w-px bg-gray-100" />
            <div className="text-[10px] text-gray-400 font-mono hidden sm:block">SYNCED: {new Date(lastSync).toLocaleTimeString()}</div>
            {currentUser && ( // Only render if currentUser exists
              <div className="flex items-center gap-4">
                <div className="relative">
                  <button onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase border border-transparent hover:border-gray-200 transition-all ${getStatusColor(currentUser.status)}`}>
                    <Circle className="w-2 h-2 fill-current" /> {currentUser.status} <ChevronDown className={`w-3 h-3 transition-transform ${isStatusMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isStatusMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      {['Available', 'Busy', 'Offline'].map((s) => (
                        <button key={s} onClick={() => updatePartnerStatus(s)} className="w-full text-left px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2"><Circle className={`w-2 h-2 fill-current ${s === 'Available' ? 'text-green-500' : s === 'Busy' ? 'text-orange-500' : 'text-gray-300'}`} /> {s}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setCurrentView('settings')}>
                  <img src={currentUser.image} className="w-9 h-9 rounded-xl object-cover border border-gray-200 shadow-sm" />
                  <div className="hidden sm:block text-left leading-none"><p className="text-sm font-bold text-gray-900 group-hover:text-[#1E71B8] transition-colors">{currentUser.name}</p><p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">{currentUser.role}</p></div>
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 p-8 lg:p-10">{renderContent()}</main>
      </div>
    </div>
  );
}

const NavItem: React.FC<any> = ({ icon: Icon, label, active, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center px-4 py-3 rounded-xl text-sm font-bold transition-all ${active ? 'bg-[#1E71B8] text-white shadow-lg shadow-blue-100' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}>
    <Icon className={`w-4 h-4 mr-3 ${active ? 'text-white' : 'text-gray-400'}`} />
    {label}
  </button>
);

// Internal Messages component deleted. Using imported Messages from pages/PartnerMessagesPage.tsx

export default PartnerApp;