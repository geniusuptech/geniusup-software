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
import { MOCK_REQUESTS, MOCK_PARTNERS, MOCK_UNIVERSITIES, MOCK_PROGRAMS } from '../data';
import { getGlobalStudents, subscribeToStudents, getGlobalRequests, deleteStudent, updateGlobalRequests } from '../utils/globalState';
import { getRiskLevel } from '../utils/studentUtils';
import { exportToExcel } from '../utils/exportUtils';
import StudentsTable from "@/components/common/StudentsTable";

interface StudentsPageProps {
  navigateToMessages: (recipientId: string, recipientType: 'student' | 'partner') => void;
  broadcast: (type: string, data: any) => void;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({ navigateToMessages, broadcast }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Universities');
  const [filterPriority, setFilterPriority] = useState('All Programs');
  const [filterType, setFilterType] = useState('All Risk Levels');
  const [alert, setAlert] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{ type: 'assign' | 'create'; isOpen: boolean }>({ type: 'create', isOpen: false });
  const [page, setPage] = useState(1);
  const [students, setStudents] = useState<any[]>(getGlobalStudents());

  const [selectedStudentForAction, setSelectedStudentForAction] = useState<any | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3500);
  };

  const handleUpdateGlobalRequests = (partner: any) => {
    if (!selectedStudentForAction) return;

    const currentRequests = getGlobalRequests();
    // Check if student already has a pending or open request
    const existingReqIndex = currentRequests.findIndex(r => r.user.name === selectedStudentForAction.name && (r.status === 'Open' || r.status === 'Pending'));

    let updatedRequests;
    if (existingReqIndex !== -1) {
      updatedRequests = currentRequests.map((req, idx) =>
        idx === existingReqIndex ? { ...req, assignedPartnerName: partner.name, assignedPartnerId: partner.id, status: 'Pending' } : req
      );
    } else {
      const newRequest: SupportRequest = {
        id: `r-${Date.now()}`,
        requestId: `REQ-${Math.floor(Math.random() * 9000) + 1000}`,
        user: {
          id: selectedStudentForAction.id,
          name: selectedStudentForAction.name,
          details: `${selectedStudentForAction.program}, ${selectedStudentForAction.year} • ${selectedStudentForAction.university}`,
          image: selectedStudentForAction.avatar
        },
        category: 'Academic Support Request',
        status: 'Pending',
        description: 'New assignment from coordinator dashboard.',
        submittedDate: new Date().toLocaleDateString(),
        tag: 'New',
        assignedPartnerName: partner.name,
        assignedPartnerId: partner.id,
        secondaryLabel: 'Assigned'
      };
      updatedRequests = [newRequest, ...currentRequests];
    }

    updateGlobalRequests(updatedRequests);
    broadcast('UPDATE_REQUESTS', updatedRequests);
  };

  const handleDeleteStudent = (studentId: string) => {
    if (window.confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
      deleteStudent(studentId);
      notify('Student successfully deleted.');
    }
  };

  const handleViewDetails = (student: any) => {
    setSelectedStudentForAction(student);
    setIsDetailsModalOpen(true);
  };

  const handleAssignStudent = (student: any) => {
    setSelectedStudentForAction(student);
    setModalState({ type: 'assign', isOpen: true });
  };

  const handleExportXLSX = () => {
    const headers = [
      "ID", "Name", "Email", "University", "Program", "Year", "GPA", "GPA Label", "Risk", "Last Activity"
    ];

    const data = filteredStudents.map(s => [
      s.id,
      s.name,
      s.email,
      s.university,
      s.program,
      s.year,
      s.gpa,
      s.gpaLabel,
      s.risk,
      s.lastActivity,
    ]);

    const sheets = [
      {
        name: "Students Data",
        data: [headers, ...data],
      },
    ];

    exportToExcel(sheets, "Students_Report");
    notify("Students report exported successfully!");
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchesSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUni = filterStatus === 'All Universities' || s.university === filterStatus;
      const matchesRisk = filterType === 'All Risk Levels' || getRiskLevel(s.gpa) === filterType;
      return matchesSearch && matchesUni && matchesRisk;
    });
  }, [searchQuery, filterStatus, filterType, students]);

  // Effect to subscribe to globalStudents changes
  useEffect(() => {
    const unsubscribe = subscribeToStudents((updatedStudents) => {
      setStudents(updatedStudents);
    });
    return () => unsubscribe();
  }, []);

  // --- STANDARD PAGE VIEW ---
  return (
    <div className="p-8 max_w_7xl mx_auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      <AssignModal
        isOpen={modalState.isOpen && modalState.type === 'assign'}
        category="Academic Support"
        partners={MOCK_PARTNERS}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onAssign={(p) => {
          handleUpdateGlobalRequests(p);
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
              <button onClick={() => setIsDetailsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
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
                  <p className="text-3xl text-blue-600">{selectedStudentForAction.gpa}%</p>
                </div>
                <div className={`p-4 rounded-2xl border ${selectedStudentForAction.risk === 'Safe' ? 'bg-green-50' : 'bg-red-50'}`}>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Risk Status</p>
                  <p className={`text-xl font-black ${selectedStudentForAction.risk === 'Safe' ? 'text-green-700' : 'text-red-700'}`}>{selectedStudentForAction.risk}</p>
                </div>
              </div>
              <div className="space-y-3 pt-4">
                <button onClick={() => { setIsDetailsModalOpen(false); navigateToMessages(selectedStudentForAction.id, 'student'); }} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg flex items-center justify-center gap-3 active:scale-[0.98]">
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
        <div className="flex gap-2">
          <button
            onClick={handleExportXLSX}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Download size={16} /> Export XLSX
          </button>
          {/* Bulk delete button removed */}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Students" value={filteredStudents.length} icon={Group} color="blue" />
        <StatCard label="Safe" value={filteredStudents.filter(t => t.risk === 'Safe').length} icon={CheckCircle2} color="green" />
        <StatCard label="At Risk" value={filteredStudents.filter(t => t.risk === 'At Risk').length} icon={AlertTriangle} color="orange" />
        <StatCard label="Critical" value={filteredStudents.filter(t => t.risk === 'Critical').length} icon={FileWarning} color="red" />
        <StatCard
          label="Interventions"
          // AMENDED: Now counts everything NOT completed to show active work
          value={getGlobalRequests().filter(t => t.status !== 'Completed').length}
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

      {/* Pagination logic */}
      {/* Assuming a fixed pageSize of 10 for now, as defined in StudentsTable props */}
      {/* This needs to be consistent with the pageSize prop passed to StudentsTable */}
      {/* For dynamic pageSize, it should be a state variable */}
      {/* The current pageSize of 10 is hardcoded in the StudentsTable's props */}
      {/* If this needs to be dynamic later, we should move pageSize to a state. */}
      {/* Given the context, pageSize is likely intended to be constant. */}
      {/* Adjusting startIndex and endIndex based on page and assumed pageSize=10 */}
      {/* Note: 'page' is 1-indexed for display, but 0-indexed for array slicing */}
      {
        (() => {
          const currentPageSize = 10; // Or from a state variable, if introduced
          const startIndex = (page - 1) * currentPageSize;
          const endIndex = startIndex + currentPageSize;
          const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

          return (
            <StudentsTable
              students={paginatedStudents.map(s => ({
                ...s,
                avatarUrl: s.avatar,
                gpa: s.gpa.toFixed(2),
                gpaLabel: s.gpa >= 70 ? 'Excellent' : s.gpa >= 50 ? 'Average' : 'Failing', // Consistent with DashboardPage
                risk: getRiskLevel(s.gpa), // Use getRiskLevel
              }))}
              onView={handleViewDetails}
              onMessage={(student) => navigateToMessages(student.id, 'student')} // Update here
              onAssign={handleAssignStudent}
              onDelete={handleDeleteStudent}
              page={page}
              pageSize={currentPageSize}
              total={filteredStudents.length}
              onPageChange={setPage}
            />
          );
        })()
      }
    </div>
  );
};