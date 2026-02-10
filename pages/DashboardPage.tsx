import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ClipboardList, Clock, Loader2, CheckCircle2, AlertTriangle, Filter, Plus, Zap,
  Download, Upload, Group, GroupIcon, PersonStanding, FileWarning, GitGraph,
  Handshake, Search, Send, Paperclip, MoreHorizontal, ChevronLeft, Info, X,
  MessageSquare
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { FilterBar } from '../components/requests/FilterBar';
import { AssignModal } from '../components/requests/AssignModal';
import { CreateRequestModal } from '../components/requests/CreateRequestModal';
import RiskDistributor from '../components/common/RiskDistributor';
import { SupportRequest, RiskLevel, Status } from '../types';
import { MOCK_REQUESTS, MOCK_PARTNERS, MOCK_UNIVERSITIES, MOCK_PROGRAMS, simulateIncomingStudent } from '../data';
import { updateGlobalStudents, getGlobalRequests, subscribeToRequests, updateGlobalRequests, getGlobalStudents, subscribeToStudents, deleteStudent } from '../utils/globalState';
import { getRiskLevel } from '../utils/studentUtils';
import { exportToExcel } from '../utils/exportUtils';
import StudentsTable from "@/components/common/StudentsTable";
import { StudentDetailsModal } from '../components/common/StudentDetailsModal'; // New import

interface DashboardPageProps {
  navigateToMessages: (recipientId: string, recipientType: 'student' | 'partner') => void;
  broadcast: (type: string, data: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigateToMessages, broadcast }) => {
  const [tickets, setTickets] = useState<SupportRequest[]>(getGlobalRequests());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Universities');
  const [filterPriority, setFilterPriority] = useState('All Programs');
  const [filterType, setFilterType] = useState('All Risk Levels');
  const [alert, setAlert] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{ type: 'assign' | 'create'; req?: SupportRequest | null; isOpen: boolean }>({ type: 'create', isOpen: false });
  const [page, setPage] = React.useState(1);
  const [requests, setRequests] = useState<SupportRequest[]>(getGlobalRequests());
  const [students, setStudents] = useState<any[]>(getGlobalStudents());

  useEffect(() => {
    const unsubscribe = subscribeToRequests((updatedRequests) => {
      setRequests(updatedRequests);
      setTickets(updatedRequests);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToStudents((updatedStudents) => {
      setStudents(updatedStudents);
    });
    return () => unsubscribe();
  }, []);

  const [isStudentDetailsModalOpen, setIsStudentDetailsModalOpen] = useState(false); // New state
  const [studentForDetails, setStudentForDetails] = useState<any | null>(null); // New state
  const [selectedStudentForAssignment, setSelectedStudentForAssignment] = useState<any | null>(null);

  const handleViewDetails = (student: any) => {
    setStudentForDetails(student);
    setIsStudentDetailsModalOpen(true);
  };

  const handleAssignStudent = (student: any) => {
    setSelectedStudentForAssignment(student);
    setModalState({ type: 'assign', req: null, isOpen: true });
  };

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3500);
  };

  const handleDeleteStudent = (studentId: string) => {
    if (window.confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
      deleteStudent(studentId);
      notify('Student successfully deleted.');
    }
  };

  const handleExportXLSX = () => {
    const sheets = [];

    const overviewHeaders = ["Metric", "Value"];
    const overviewData = [
      ["Total Students", filteredStudents.length],
      ["At-Risk Students", filteredStudents.filter(s => getRiskLevel(s.gpa) !== 'Safe').length],
      ["Average GPA", filteredStudents.length > 0 ? (filteredStudents.reduce((acc, s) => acc + s.gpa, 0) / filteredStudents.length).toFixed(1) + '%' : 'N/A'],
      ["Active Interventions", requests.filter(t => {
        const studentNames = new Set(filteredStudents.map(s => s.name));
        return (t.status === 'Pending') && studentNames.has(t.user?.name);
      }).length],
    ];
    sheets.push({ name: "Overview", data: [overviewHeaders, ...overviewData] });

    const studentsHeaders = [
      "ID", "Name", "Email", "University", "Program", "Year", "GPA", "GPA Label", "Risk", "Last Activity"
    ];
    const studentsData = filteredStudents.map(s => [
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
    sheets.push({ name: "Students List", data: [studentsHeaders, ...studentsData] });

    const interventionsHeaders = ["Request ID", "Student Name", "Category", "Status", "Description", "Submitted Date", "Assigned Partner"];
    const interventionsData = requests.filter(t => t.status === 'Pending' || t.status === 'Open').map(req => [
      req.requestId,
      req.user?.name || 'N/A',
      req.category,
      req.status,
      req.description,
      req.submittedDate,
      req.assignedPartnerName || 'N/A',
    ]);
    sheets.push({ name: "Active Interventions", data: [interventionsHeaders, ...interventionsData] });

    exportToExcel(sheets, "Dashboard_Report");
    notify("Dashboard report exported successfully!");
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFilterStatus('All Universities');
    setFilterPriority('All Programs');
    setFilterType('All Risk Levels');
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchesSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUniversity = filterStatus === 'All Universities' || s.university === filterStatus;
      const matchesProgram = filterPriority === 'All Programs' || s.program === filterPriority;
      const matchesRisk = filterType === 'All Risk Levels' || s.risk === filterType;
      return matchesSearch && matchesUniversity && matchesProgram && matchesRisk;
    });
  }, [searchQuery, filterStatus, filterPriority, filterType, students]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      <AssignModal
        isOpen={modalState.isOpen && modalState.type === 'assign'}
        category="Academic Support"
        partners={MOCK_PARTNERS}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onAssign={(p) => {
          // Logic to update global requests when a student is assigned to a partner
          const currentRequests = getGlobalRequests();
          const studentName = selectedStudentForAssignment?.name;

          if (studentName) {
            let updatedRequests;
            const existingRequestIndex = currentRequests.findIndex(r => r.user.name === studentName);

            if (existingRequestIndex !== -1) {
              updatedRequests = currentRequests.map((r, i) =>
                i === existingRequestIndex ? { ...r, assignedPartnerName: p.name, assignedPartnerId: p.id, status: 'Pending' as const } : r
              );
            } else {
              const newReq: SupportRequest = {
                id: `r-${Date.now()}`,
                requestId: `REQ-24-${Math.floor(Math.random() * 900) + 100}`,
                user: {
                  name: studentName,
                  details: `${selectedStudentForAssignment.program}, ${selectedStudentForAssignment.year} • ${selectedStudentForAssignment.university}`,
                  image: selectedStudentForAssignment.avatar,
                  id: selectedStudentForAssignment.id // Ensure Student ID is preserved
                },
                category: 'Academic Support Request',
                status: 'Pending',
                description: `Request for ${studentName} assigned to ${p.name}`,
                submittedDate: 'Just Now',
                tag: 'Normal',
                assignedPartnerName: p.name,
                assignedPartnerId: p.id
              };
              updatedRequests = [newReq, ...currentRequests];
            }

            updateGlobalRequests(updatedRequests);
            broadcast('UPDATE_REQUESTS', updatedRequests);
          }

          notify(`Assigned ${selectedStudentForAssignment?.name || 'student'} to ${p.name}`);
          setModalState({ ...modalState, isOpen: false });
        }}
      />

      <CreateRequestModal
        isOpen={modalState.isOpen && modalState.type === 'create'}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onCreate={(data) => {
          const newReq: SupportRequest = {
            id: Date.now().toString(),
            requestId: `REQ-24-${Math.floor(Math.random() * 900) + 100}`,
            user: { name: data.studentName, details: 'Manual Entry', image: '' },
            category: data.category,
            status: 'Open',
            description: data.description,
            submittedDate: 'Just Now',
            tag: 'Normal'
          };
          const updatedRequests = [newReq, ...getGlobalRequests()];
          updateGlobalRequests(updatedRequests);
          broadcast('UPDATE_REQUESTS', updatedRequests);
          notify("Request successfully created.");
        }}
      />

      {/* Student Details Modal (replaces UNIVERSITY DETAILS MODAL) */}
      <StudentDetailsModal
        isOpen={isStudentDetailsModalOpen}
        onClose={() => setIsStudentDetailsModalOpen(false)}
        student={studentForDetails}
        navigateToMessages={navigateToMessages}
        onAssign={handleAssignStudent}
      />

      {/* DASHBOARD HEADER */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Coordinator Dashboard</h1>
          <p className="text-gray-600">Monitor and have full operations view at a glance</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportXLSX}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Download size={16} /> Export XLSX
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={filteredStudents.length} icon={Group} color="blue" />
        <StatCard label="At-Risk Students" value={filteredStudents.filter(t => t.risk === 'At Risk').length} icon={FileWarning} color="red" />
        <StatCard label="Average GPA" value={filteredStudents.length > 0 ? (filteredStudents.reduce((acc, s) => acc + s.gpa, 0) / filteredStudents.length).toFixed(1) + '%' : 'N/A'} icon={GitGraph} color="green" />
        <StatCard label="Active Interventions" value={requests.filter(t => {
          const studentNames = new Set(filteredStudents.map(s => s.name));
          return (t.status === 'Pending') && studentNames.has(t.user?.name);
        }).length} icon={Handshake} color="orange" />

      </div>

      <RiskDistributor
        data={[
          filteredStudents.filter(s => s.gpa >= 50).length,
          filteredStudents.filter(s => s.gpa >= 40 && s.gpa <= 49).length,
          filteredStudents.filter(s => s.gpa <= 39).length
        ]}
      />

      <FilterBar
        searchQuery={searchQuery} onSearchChange={setSearchQuery}
        filterStatus={filterStatus} onStatusChange={setFilterStatus}
        filterPriority={filterPriority} onPriorityChange={setFilterPriority}
        filterType={filterType} onTypeChange={setFilterType}
        onReset={resetFilters} universities={MOCK_UNIVERSITIES} programs={MOCK_PROGRAMS}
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
                gpaLabel: s.gpa >= 70 ? 'Excellent' : s.gpa >= 50 ? 'Average' : 'Failing',
                risk: getRiskLevel(s.gpa),
              }))}
              onView={handleViewDetails}
              onMessage={(student) => navigateToMessages(student.id, 'student')}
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