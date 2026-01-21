import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Clock, CheckCircle2, AlertTriangle, Download, Group, 
  FileWarning, Handshake, Send, Paperclip, MoreHorizontal, 
  ChevronLeft, Info, X, MessageSquare 
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { FilterBar } from '../components/requests/FilterBar';
import { AssignModal } from '../components/requests/AssignModal';
import { SupportRequest } from '../types';
import { MOCK_REQUESTS, MOCK_PARTNERS, MOCK_STUDENTS, MOCK_UNIVERSITIES, MOCK_PROGRAMS } from '../data';
import StudentsTable from "@/components/common/StudentsTable";

export const StudentsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Universities');
  const [filterPriority, setFilterPriority] = useState('All Programs');
  const [filterType, setFilterType] = useState('All Risk Levels');
  const [alert, setAlert] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{ type: 'assign' | 'create'; isOpen: boolean }>({ type: 'create', isOpen: false });
  const [page, setPage] = useState(1);

  // --- SHARED CHAT & PROFILE STATES ---
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null); 
  const [selectedStudentForAction, setSelectedStudentForAction] = useState<any | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [localMessages, setLocalMessages] = useState<Record<string, any[]>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedStudent, localMessages]);

  // --- SHARED HANDLERS ---
  const handleViewDetails = (student: any) => {
    setSelectedStudentForAction(student);
    setIsDetailsModalOpen(true);
  };

  const handleTriggerChat = (student: any) => {
    setSelectedStudent(student);
  };

  const handleAssignStudent = (student: any) => {
    setSelectedStudentForAction(student);
    setModalState({ type: 'assign', isOpen: true });
  };

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3500);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !selectedStudent) return;
    const studentId = selectedStudent.id;
    const newMessage = { 
      id: Date.now(), 
      text: chatInput, 
      sender: 'coordinator', 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    };
    setLocalMessages(prev => ({ ...prev, [studentId]: [...(prev[studentId] || []), newMessage] }));
    setChatInput('');
  };

  const filteredStudents = useMemo(() => {
    return MOCK_STUDENTS.filter(s => {
      const matchesSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUni = filterStatus === 'All Universities' || s.university === filterStatus;
      const matchesRisk = filterType === 'All Risk Levels' || s.risk === filterType;
      return matchesSearch && matchesUni && matchesRisk;
    });
  }, [searchQuery, filterStatus, filterType]);

  // --- STANDARDIZED CHAT VIEW ---
  if (selectedStudent) {
    const history = localMessages[selectedStudent.id] || [];
    return (
      <div className="p-8 max-w-7xl mx-auto h-[85vh] flex flex-col space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelectedStudent(null)} className="flex items-center gap-2 text-slate-600 hover:text-blue-600 font-bold transition-all px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm">
            <ChevronLeft size={18} /> Back to Directory
          </button>
          <div className="px-4 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-black uppercase tracking-widest border border-blue-100">
            Active Intervention Mode
          </div>
        </div>
        
        <div className="flex-1 flex bg-white rounded-[1.5rem] border border-slate-200 shadow-xl overflow-hidden">
          <div className="w-80 border-r border-slate-200 bg-slate-50/50 hidden md:flex flex-col">
            <div className="p-6 bg-white border-b border-slate-200">
               <h3 className="font-bold text-gray-900 tracking-tight text-lg flex items-center gap-2">
                 <Clock size={20} className="text-blue-600" /> Recent Chats
               </h3>
            </div>
            <div className="flex-1 overflow-y-auto">
              {MOCK_STUDENTS.slice(0, 10).map(s => (
                <div 
                  key={s.id} 
                  onClick={() => setSelectedStudent(s)} 
                  className={`p-4 mx-2 my-1 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${selectedStudent.id === s.id ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-white hover:shadow-sm text-slate-700'}`}
                >
                  <img src={s.avatar} className={`w-10 h-10 rounded-full border-2 ${selectedStudent.id === s.id ? 'border-blue-400' : 'border-white'}`} alt="" />
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold text-sm truncate ${selectedStudent.id === s.id ? 'text-white' : 'text-gray-900'}`}>{s.name}</p>
                    <p className={`text-[10px] font-bold uppercase ${selectedStudent.id === s.id ? 'text-blue-100' : 'text-slate-400'}`}>{s.risk} RISK</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-white">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img src={selectedStudent.avatar} className="w-12 h-12 rounded-full object-cover border-2 border-slate-100" alt={selectedStudent.name} />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div>
                  <h2 className="font-bold text-gray-900 text-xl tracking-tight leading-none">{selectedStudent.name}</h2>
                  <p className="text-xs text-blue-600 font-bold mt-1 uppercase tracking-wider">{selectedStudent.university} • {selectedStudent.program}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"><Info size={22} /></button>
                <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"><MoreHorizontal size={22} /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
              <div className="flex justify-center text-[10px] font-black bg-slate-200/50 text-slate-500 px-4 py-1.5 rounded-lg uppercase tracking-[0.2em]">Intervention History</div>
              
              <div className="flex justify-start">
                <div className="max-w-[80%] p-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-600 shadow-sm rounded-tl-none">
                  <div className="flex items-center gap-2 mb-2 text-blue-600">
                    <AlertTriangle size={14} />
                    <span className="font-black text-[10px] uppercase">System Notice</span>
                  </div>
                  Student {selectedStudent.name} has been flagged for academic intervention based on recent GPA data.
                  <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-tighter text-right">08:30 AM</p>
                </div>
              </div>

              {history.map((m: any) => (
                <div key={m.id} className={`flex ${m.sender === 'coordinator' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl text-sm shadow-sm border ${m.sender === 'coordinator' ? 'bg-blue-600 border-blue-700 text-white rounded-tr-none' : 'bg-white border-slate-200 text-slate-700 rounded-tl-none'}`}>
                    {m.text}
                    <div className={`flex items-center justify-end gap-1 mt-2 ${m.sender === 'coordinator' ? 'text-blue-100' : 'text-slate-400'}`}>
                      <span className="text-[9px] font-bold uppercase tracking-tighter">{m.time}</span>
                      {m.sender === 'coordinator' && <CheckCircle2 size={12} />}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 bg-white border-t border-slate-200">
              <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border-2 border-slate-100 focus-within:border-blue-600 transition-all shadow-sm">
                <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors"><Paperclip size={20} /></button>
                <input 
                  value={chatInput} 
                  onChange={(e) => setChatInput(e.target.value)} 
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} 
                  placeholder="Record intervention notes or message student..." 
                  className="flex-1 bg-transparent outline-none text-sm font-medium p-2 text-gray-900 placeholder:text-slate-400" 
                />
                <button 
                  onClick={handleSendMessage} 
                  disabled={!chatInput.trim()}
                  className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg ${chatInput.trim() ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                >
                  <Send size={18} /> Send
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- STANDARD PAGE VIEW ---
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      <AssignModal 
        isOpen={modalState.isOpen && modalState.type === 'assign'} 
        category="Academic Support" 
        partners={MOCK_PARTNERS} 
        onClose={() => setModalState({ ...modalState, isOpen: false })} 
        onAssign={(p) => {
          notify(`Confirmed: Assigned to ${p.name}`);
          setModalState({ ...modalState, isOpen: false });
        }} 
      />

      {isDetailsModalOpen && selectedStudentForAction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">Student Intelligence</h3>
              </div>
              <button onClick={() => setIsDetailsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20}/></button>
            </div>
            <div className="p-8 space-y-8">
               <div className="flex items-center gap-6">
                  <img 
                    src={selectedStudentForAction.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedStudentForAction.name)}&background=0284c7&color=fff&bold=true`} 
                    className="w-24 h-24 rounded-[2rem] border-4 border-white shadow-xl object-cover" 
                  />
                  <div>
                    <p className="font-black text-2xl text-gray-900 tracking-tight leading-none">{selectedStudentForAction.name}</p>
                    <p className="text-sm text-blue-600 font-bold mt-2 uppercase tracking-widest">{selectedStudentForAction.university}</p>
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">GPA Performance</p>
                    <p className="text-3xl font-black text-blue-600">{selectedStudentForAction.gpa}%</p>
                  </div>
                  <div className={`p-4 rounded-2xl border ${selectedStudentForAction.risk === 'Safe' ? 'bg-green-50' : 'bg-red-50'}`}>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Risk Status</p>
                    <p className={`text-xl font-black ${selectedStudentForAction.risk === 'Safe' ? 'text-green-700' : 'text-red-700'}`}>{selectedStudentForAction.risk}</p>
                  </div>
               </div>
               <div className="space-y-3 pt-4">
                 <button onClick={() => { setIsDetailsModalOpen(false); handleTriggerChat(selectedStudentForAction); }} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg flex items-center justify-center gap-3 active:scale-[0.98]">
                    <MessageSquare size={18} strokeWidth={3} /> Start Intervention
                 </button>
                 <button onClick={() => { setIsDetailsModalOpen(false); handleAssignStudent(selectedStudentForAction); }} className="w-full py-4 bg-white text-slate-700 border-2 border-slate-100 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-3 active:scale-[0.98]">
                    <Handshake size={18} strokeWidth={3} /> Assign to Partner
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* AMENDED HEADER: Text grouped left, Button far right */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Student Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage and monitor students across the platform</p>
        </div>
        <button 
          onClick={() => notify("Report generated.")} 
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Download size={16} /> Export Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Students" value={filteredStudents.length} icon={Group} color="blue" />
        <StatCard label="Safe" value={filteredStudents.filter(t => t.risk === 'Safe').length} icon={CheckCircle2} color="green" />
        <StatCard label="At Risk" value={filteredStudents.filter(t => t.risk === 'At Risk').length} icon={AlertTriangle} color="orange" />
        <StatCard label="Critical" value={filteredStudents.filter(t => t.risk === 'Critical').length} icon={FileWarning} color="red" />
        <StatCard 
          label="Interventions" 
          // AMENDED: Now counts everything NOT completed to show active work
          value={MOCK_REQUESTS.filter(t => t.status !== 'Completed').length} 
          icon={Handshake} 
          color="purple" 
        />
      </div>
      
      <FilterBar
        searchQuery={searchQuery} onSearchChange={setSearchQuery}
        filterStatus={filterStatus} onStatusChange={setFilterStatus}
        filterPriority={filterPriority} onPriorityChange={setFilterPriority}
        filterType={filterType} onTypeChange={setFilterType}
        onReset={() => { setSearchQuery(''); setFilterStatus('All Universities'); setFilterType('All Risk Levels'); }}
        universities={MOCK_UNIVERSITIES} programs={MOCK_PROGRAMS}
        riskLevels={[{ id: 'Safe', name: 'Safe' }, { id: 'At Risk', name: 'At Risk' }, { id: 'Critical', name: 'Critical' }]}
      />

      <StudentsTable
        students={filteredStudents.map(s => ({
          ...s,
          avatarUrl: s.avatar,
          gpa: s.gpa.toFixed(2),
          gpaLabel: s.gpa >= 50 ? 'Satisfactory' : 'Failing',
        }))}
        onView={handleViewDetails}
        onMessage={handleTriggerChat}
        onAssign={handleAssignStudent}
        page={page} pageSize={10} total={filteredStudents.length} onPageChange={setPage}
      />
    </div>
  );
};

export default StudentsPage;