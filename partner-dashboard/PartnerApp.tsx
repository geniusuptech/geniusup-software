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
import { Messages } from './pages/Messages';

// Types and Data
import { ViewState, Partner, SupportRequest, SupportLog, Status } from '../types';
import { MOCK_REQUESTS, MOCK_LOGS, STUDENTS } from '../data'; 
import { useSync } from '@/useSync';

export function PartnerApp() {
  // --- STATE DECLARATIONS ---
  const [currentUser, setCurrentUser] = useState<Partner | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [globalRequests, setGlobalRequests] = useState<SupportRequest[]>(MOCK_REQUESTS);
  const [globalLogs, setGlobalLogs] = useState<SupportLog[]>(MOCK_LOGS);
  const [lastSync, setLastSync] = useState<string>(new Date().toISOString());

  // --- REFS ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileImageRef = useRef<HTMLInputElement>(null);

  // --- SYNC LOGIC ---
  const { broadcast, sendDirect } = useSync('partner', currentUser?.id || 'partner-default', (envelope) => {
    console.log("Partner received sync:", envelope);
  });

  const channel = useMemo(() => new BroadcastChannel('dashboard_sync'), []);

  useEffect(() => {
    channel.onmessage = (event) => {
      const { type, data, timestamp } = event.data;
      if (type === 'UPDATE_LOGS') setGlobalLogs(data);
      if (type === 'UPDATE_REQUESTS') setGlobalRequests(data);
      setLastSync(timestamp);
    };
    return () => channel.close();
  }, [channel]);

  const syncData = (type: string, data: any) => {
    const timestamp = new Date().toISOString();
    //channel.postMessage({ type, data, timestamp });
    setLastSync(timestamp);
  };

  // --- HANDLERS ---
  const handleSendMessage = (text: string, studentId: string) => {
    if (!currentUser) return;
    const messageData = { text, from: currentUser.name };
    sendDirect('DIRECT_CHAT', messageData, studentId); 
    sendDirect('CHAT_MONITOR', messageData, 'coordinator'); 
  };

  const handleAddLog = (log: any) => { // Using 'any' allows us to access properties not strictly in the Interface
  const updatedLogs = [log, ...globalLogs];
  setGlobalLogs(updatedLogs);
    
    // Broadcast status update to coordinator/system
   broadcast('STATUS_UPDATE', { 
    // If requestId is missing on the log object, fallback to a unique ID
    requestId: log.requestId || log.id || 'N/A', 
    status: 'Assigned' 
  });
};

  const handleRequestUpdate = (requestId: string, updates: any) => {
    const updatedRequests = globalRequests.map(req => 
      req.requestId === requestId ? { ...req, ...updates } : req
    );
    setGlobalRequests(updatedRequests);
    syncData('UPDATE_REQUESTS', updatedRequests);
  };

  const updatePartnerStatus = (newStatus: string) => {
    if (currentUser) {
      setCurrentUser({ ...currentUser, status: newStatus as Status });
      setIsStatusMenuOpen(false);
    }
  };

  const handleGenerateReport = () => {
    const wb = XLSX.utils.book_new();
    const wsLogs = XLSX.utils.json_to_sheet(globalLogs);
    XLSX.utils.book_append_sheet(wb, wsLogs, "Support Sessions");
    
    const wsAssignments = XLSX.utils.json_to_sheet(globalRequests.map(r => ({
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
    const file = new Blob([`Invoice Data for ${invoiceId}`], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${invoiceId}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const simulateCoordinatorAssignment = () => {
    if (!currentUser || !STUDENTS || STUDENTS.length === 0) return;
    const randomStudent = STUDENTS[Math.floor(Math.random() * STUDENTS.length)];
    const newRequest: SupportRequest = {
      id: `r-new-${Date.now()}`,
      requestId: `REQ-26-${Math.floor(Math.random() * 1000)}`,
      user: { 
        name: randomStudent.name, 
        details: randomStudent.details || 'Student Record', 
        image: randomStudent.image || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150' 
      },
      category: 'Academic Support Request',
      status: 'Pending',
      description: 'Coordinator has manually assigned this student for immediate assistance.',
      submittedDate: 'Just Now',
      tag: 'New',
      assignedPartnerName: currentUser.name,
      secondaryLabel: 'Assigned'
    };
    const updatedRequests = [newRequest, ...globalRequests];
    setGlobalRequests(updatedRequests);
    syncData('UPDATE_REQUESTS', updatedRequests);
  };

  const filteredRequests = useMemo(() => {
    return globalRequests.filter(req => 
      req.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.requestId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [globalRequests, searchQuery]);

  const navToLogSupport = (studentName: string) => {
    setSelectedStudentName(studentName);
    setCurrentView('log-support');
  };

  const navToMessages = (studentName: string) => {
    setSelectedStudentName(studentName);
    setCurrentView('messages');
  };

  // --- SETTINGS VIEW COMPONENT ---
  const SettingsView = ({ partner }: { partner: Partner }) => {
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
            <button onClick={() => setActiveTab('documents')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'documents' ? 'bg-[#1E71B8] text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'}`}><FileText className="w-4 h-4" /> Invoices & Docs</button>
            <button onClick={() => setActiveTab('security')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'security' ? 'bg-[#1E71B8] text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'}`}><Shield className="w-4 h-4" /> Security</button>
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
                      <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 focus:bg-white focus:ring-4 focus:ring-[#1E71B8]/10 focus:border-[#1E71B8] outline-none transition-all font-medium text-gray-700" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Partner Role</label>
                      <input type="text" defaultValue={partner.role} disabled className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-100 text-gray-400 cursor-not-allowed font-medium" />
                    </div>
                  </div>
                  <div className="pt-6 border-t border-gray-100 flex justify-end items-center gap-4">
                    {saveSuccess && <span className="text-green-600 text-sm font-bold flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Changes Saved</span>}
                    <button onClick={handleSaveProfile} className="px-8 py-3 bg-[#1E71B8] text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95">Save Profile Updates</button>
                  </div>
                </div>
              )}
              {activeTab === 'documents' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div><h3 className="text-lg font-bold text-gray-900">Invoices & Statements</h3><p className="text-xs text-gray-500 mt-1">Download monthly payout summaries and upload expense claims.</p></div>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.png,.jpg,.jpeg" />
                    <button onClick={() => fileInputRef.current?.click()} className="flex items-center justify-center gap-2 px-6 py-2.5 bg-[#1E71B8] text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95 w-full sm:w-auto"><Upload className="w-4 h-4" /> Upload Document</button>
                  </div>
                  <div className="grid gap-3">
                    {[{ id: 'INV-2026-001', date: 'Jan 15, 2026', amount: 'R 12,450.00', status: 'Paid' }, { id: 'INV-2025-012', date: 'Dec 18, 2025', amount: 'R 8,900.00', status: 'Paid' }].map((invoice) => (
                      <div key={invoice.id} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:shadow-sm transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-blue-50 text-[#1E71B8] rounded-xl group-hover:bg-[#1E71B8] group-hover:text-white transition-colors"><FileCheck className="w-5 h-5" /></div>
                          <div><p className="text-sm font-bold text-gray-900">{invoice.id}</p><p className="text-[10px] text-gray-500 font-bold uppercase tracking-tight">{invoice.date} • {invoice.amount}</p></div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="hidden sm:block px-2 py-1 bg-green-100 text-green-700 text-[10px] font-black uppercase rounded mr-2">{invoice.status}</span>
                          <button onClick={() => handleDownloadInvoice(invoice.id)} className="p-2 text-gray-400 hover:text-[#1E71B8] hover:bg-blue-50 rounded-lg transition-all"><Download className="w-5 h-5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Security & Access</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-5 rounded-2xl border border-gray-100">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gray-50 rounded-xl text-gray-400"><Key className="w-5 h-5" /></div>
                        <div><p className="text-sm font-bold text-gray-900">Account Password</p><p className="text-xs text-gray-500">Last changed 4 months ago</p></div>
                      </div>
                      <button onClick={() => alert("Update Password...")} className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50 transition-all">Update</button>
                    </div>
                    <div className="flex items-center justify-between p-5 rounded-2xl border border-gray-100">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-50 rounded-xl text-[#1E71B8]"><Smartphone className="w-5 h-5" /></div>
                        <div>
                          <div className="flex items-center gap-2"><p className="text-sm font-bold text-gray-900">Two-Factor Authentication</p><span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-[8px] font-black uppercase rounded">Active</span></div>
                          <p className="text-xs text-gray-500">Secure your account with mobile verification</p>
                        </div>
                      </div>
                      <button onClick={() => alert("Configure 2FA...")} className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50 transition-all">Configure</button>
                    </div>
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
      case 'dashboard': return <Dashboard partner={currentUser} requests={filteredRequests} logs={globalLogs} />;
      case 'assignments': return (
        <Assignments 
          partner={currentUser} requests={filteredRequests} 
          onUpdateRequests={setGlobalRequests} 
          onSimulateRequest={simulateCoordinatorAssignment}
          onLogSession={navToLogSupport}
          onMessage={navToMessages}
        />
      );
      case 'log-support': return <LogSupport onAddLog={handleAddLog} preSelectedStudentName={selectedStudentName} />;
      case 'reports': return (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div><h2 className="text-xl font-bold">System Reports</h2><p className="text-sm text-gray-500">Export multi-sheet data.</p></div>
            <button onClick={handleGenerateReport} className="flex items-center gap-2 px-6 py-3 bg-[#1E71B8] text-white rounded-xl font-bold hover:bg-blue-700 transition-all"><Download className="w-4 h-4" /> Generate XLSX Report</button>
          </div>
          <Reports logs={globalLogs} />
        </div>
      );
      case 'messages': return <Messages partner={currentUser} requests={globalRequests} initialStudentName={selectedStudentName} />;
      case 'settings': return <SettingsView partner={currentUser} />;
      default: return <Dashboard partner={currentUser} requests={filteredRequests} logs={globalLogs} />;
    }
  };

  if (!currentUser) return <Login onLogin={setCurrentUser} />;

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
          <NavItem icon={Users} label="Assignments" active={currentView === 'assignments'} onClick={() => setCurrentView('assignments')} />
          <NavItem icon={MessageSquare} label="Messages" active={currentView === 'messages'} onClick={() => setCurrentView('messages')} />
          <div className="pt-6 pb-2"><p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Operations</p></div>
          <NavItem icon={FileEdit} label="Log Support" active={currentView === 'log-support'} onClick={() => setCurrentView('log-support')} />
          <NavItem icon={FileText} label="Reports" active={currentView === 'reports'} onClick={() => setCurrentView('reports')} />
          <div className="pt-6 pb-2"><p className="px-4 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Account</p></div>
          <NavItem icon={SettingsIcon} label="Settings" active={currentView === 'settings'} onClick={() => setCurrentView('settings')} />
          <button onClick={() => setCurrentUser(null)} className="w-full flex items-center px-4 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 mt-12 transition-all"><LogOut className="w-5 h-5 mr-3" /> Sign Out</button>
        </nav>
      </aside>

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10 px-8 flex justify-between items-center">
          <div className="hidden md:flex items-center bg-gray-50 rounded-2xl px-3 py-2 w-96 border border-gray-100 focus-within:ring-2 focus-within:ring-[#1E71B8]/10 transition-all">
            <Search className="w-4 h-4 text-gray-400 mr-2" />
            <input type="text" placeholder="Search students..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-transparent border-none outline-none text-sm w-full" />
          </div>
          <div className="flex items-center gap-6">
            <div className="text-[10px] text-gray-400 font-mono hidden sm:block">SYNCED: {new Date(lastSync).toLocaleTimeString()}</div>
            <button className="relative text-gray-400 hover:text-gray-600 transition-colors"><Bell className="w-5 h-5" /><span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span></button>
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

export default PartnerApp;