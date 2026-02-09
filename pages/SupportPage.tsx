import React, { useState, useMemo } from 'react';
import {
  ClipboardList, Clock, Loader2, CheckCircle2, AlertTriangle,
  Filter, Plus, Search, MoreVertical, Calendar as CalendarIcon,
  User, Tag, ChevronRight, X, Zap, CheckCircle, PlayCircle,
  History, CheckSquare, Square, Trash2, Mail, Phone,
  FileSpreadsheet, Download, UserPlus // Added for Export UI
} from 'lucide-react';
// --- NEW IMPORT FOR EXPORT FUNCTIONALITY ---
import * as XLSX from 'xlsx';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { SupportRequest, Partner } from '../types';
import { MOCK_REQUESTS, MOCK_PARTNERS } from '../data';
import { getGlobalRequests, updateGlobalRequests, subscribeToRequests } from '../utils/globalState';

// --- UPDATED TYPES FOR HISTORY ---
interface EnhancedRequest extends SupportRequest {
  history?: { status: string; timestamp: string }[];
}

// --- MODAL COMPONENTS ---

const AssignModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onAssign: (partner: Partner) => void;
  category: string;
}> = ({ isOpen, onClose, onAssign, category }) => {
  if (!isOpen) return null;

  const isWellness = category.toLowerCase().includes('wellness');
  const availablePartners = MOCK_PARTNERS.filter(p =>
    p.status === 'Available' &&
    (isWellness ? p.role.includes('Wellness') : !p.role.includes('Wellness'))
  );

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in duration-200 border border-gray-100">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Select Available Provider</h3>
            <p className="text-xs text-gray-500 font-medium mt-0.5">{availablePartners.length} Partners Ready</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-3 space-y-1.5 max-h-[60vh] overflow-y-auto">
          {availablePartners.length > 0 ? (
            availablePartners.map(p => {
              const initials = p.name.split(' ').map(n => n[0]).join('').toUpperCase();
              return (
                <div
                  key={p.id}
                  onClick={() => onAssign(p)}
                  className="p-3 border border-gray-100 rounded-lg hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer flex items-center gap-4 group transition-all"
                >
                  <div className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-white shadow-sm shrink-0 ${p.role.includes('Wellness') ? 'bg-purple-600' : 'bg-blue-600'}`}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-900 truncate group-hover:text-blue-600">{p.name}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-medium tracking-wider truncate">{p.specialization}</p>
                  </div>
                  <ChevronRight size={14} className="text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-gray-400 text-sm font-medium italic">No available partners found matching this request.</div>
          )}
        </div>
      </div>
    </div>
  );
};

const CreateRequestModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onCreate: (req: { studentName: string; category: SupportRequest['category']; description: string }) => void
}> = ({ isOpen, onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    studentName: '',
    category: 'Academic Support Request' as SupportRequest['category'],
    description: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName.trim() || !formData.description.trim()) return;
    onCreate(formData);
    setFormData({ studentName: '', category: 'Academic Support Request', description: '' });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl p-8 animate-in zoom-in duration-300 border border-gray-100">
        <h3 className="text-xl font-bold text-gray-900 mb-6 tracking-tight">Create New Request</h3>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Student Full Name</label>
            <input
              required
              type="text"
              value={formData.studentName}
              onChange={e => setFormData({ ...formData, studentName: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
              placeholder="e.g. Lerato Khumalo"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Request Category</label>
            <select
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value as any })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 outline-none cursor-pointer focus:border-blue-500"
            >
              <option value="Academic Support Request">Academic Support</option>
              <option value="Wellness Support Request">Wellness Support</option>
              <option value="Technical Support Request">Technical Support</option>
              <option value="Financial Aid Request">Financial Aid</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Details of Request</label>
            <textarea
              required
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 h-28 outline-none focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 transition-all resize-none"
              placeholder="Describe the student's needs..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white border border-gray-200 rounded-lg font-bold text-gray-500 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-all active:scale-95">Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- REQUEST ITEM WITH ACTION HANDLERS ---

const RequestItem: React.FC<{
  request: EnhancedRequest;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onAssign: (req: EnhancedRequest) => void;
  onUpdateStatus: (id: string, status: SupportRequest['status']) => void;
  onDelete: (id: string) => void;
  onCancel: (id: string) => void;
}> = ({ request, isSelected, onSelect, onAssign, onUpdateStatus, onDelete, onCancel }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const isNew = request.status === 'Open';
  const categoryPrefix = request.category.split(' ')[0];
  const initials = request.user.name.split(' ').map(n => n[0]).join('').toUpperCase();
  const avatarColors: Record<string, string> = { Academic: 'bg-blue-600', Wellness: 'bg-purple-600', Technical: 'bg-indigo-600', Financial: 'bg-rose-600' };

  return (
    <div className={`bg-white rounded-xl border p-6 flex flex-col md:flex-row gap-6 hover:shadow-md transition-all border-gray-200 ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50/30' : ''} ${isNew ? 'border-l-4 border-l-blue-600' : ''}`}>
      {/* Selection Checkbox */}
      <button onClick={() => onSelect(request.id)} className="pt-1 text-gray-300 hover:text-blue-600 transition-colors">
        {isSelected ? <CheckSquare className="text-blue-600" size={20} /> : <Square size={20} />}
      </button>

      <div className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm ${avatarColors[categoryPrefix] || 'bg-gray-400'}`}>
        {initials}
      </div>

      <div className="flex-1 space-y-2.5 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-lg font-bold text-gray-900 leading-none">{request.user.name}</h3>
          <StatusBadge status={request.status} />
          {isNew && <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full tracking-wider">NEW</span>}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-[10px] font-bold text-slate-400 hover:text-blue-600 flex items-center gap-1 transition-colors"
          >
            <History size={12} /> {showHistory ? 'HIDE HISTORY' : 'VIEW HISTORY'}
          </button>
        </div>

        {showHistory && request.history && (
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 animate-in slide-in-from-top-2 duration-200">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Audit Trail</p>
            {request.history.map((h, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-slate-600 mb-1">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400"></div>
                <span className="font-bold">{h.status}</span>
                <span className="text-slate-400 text-[10px]">— {h.timestamp}</span>
              </div>
            ))}
          </div>
        )}

        <p className="text-sm font-medium text-gray-500 leading-none">{request.category} • {request.user.details}</p>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Request ID: #{request.requestId}</p>
        <p className="text-sm text-gray-600 leading-relaxed max-w-4xl">{request.description}</p>

        <div className="flex flex-wrap items-center gap-6 pt-1 text-[10px] font-bold text-gray-400 uppercase tracking-wide">
          <div className="flex items-center gap-1.5 shrink-0"><CalendarIcon size={14} /> Submitted: {request.submittedDate}</div>
          {(request.assignedPartnerName || request.secondaryLabel) && (
            <div className="flex items-center gap-1.5 text-gray-700 shrink-0">
              <User size={14} className="text-gray-400" />
              {request.secondaryLabel || 'Assigned'}: <span className="text-blue-600 font-bold">{request.secondaryDate || request.assignedPartnerName}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 shrink-0"><Tag size={14} /> {request.tag}</div>
          {request.user.email && (
            <a href={`mailto:${request.user.email}`} className="flex items-center gap-1.5 text-blue-600 hover:underline shrink-0 capitalize">
              <Mail size={14} /> {request.user.email}
            </a>
          )}
          {request.user.phone && (
            <a href={`tel:${request.user.phone}`} className="flex items-center gap-1.5 text-blue-600 hover:underline shrink-0 capitalize">
              <Phone size={14} /> Phone: {request.user.phone}
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-col justify-between items-end min-w-[160px] shrink-0 relative">
        <div className="flex flex-col items-end gap-2">
          <button onClick={() => setShowMenu(!showMenu)} className="text-gray-300 hover:text-gray-500 transition-colors p-1">
            <MoreVertical size={20} />
          </button>
        </div>

        <div className="flex flex-col items-end gap-2 w-full">
          {['Open', 'Cancelled'].includes(request.status) && (
            <button
              onClick={() => onAssign(request)}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <UserPlus size={14} /> Assign Partner
            </button>
          )}

          {!['Completed', 'Resolved'].includes(request.status) && (
            <button
              onClick={() => onCancel(request.id)}
              className="w-full px-4 py-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl text-[10px] font-bold uppercase tracking-wider hover:bg-amber-100 transition-colors flex items-center justify-center gap-2"
            >
              <X size={12} /> Cancel Request
            </button>
          )}
        </div>

        {showMenu && (
          <div className="absolute right-0 mt-8 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-10 py-2 animate-in zoom-in-95 duration-100">
            <p className="px-4 py-1 text-[10px] font-black text-gray-400 uppercase">Update Status</p>
            <button onClick={() => { onUpdateStatus(request.id, 'In Progress'); setShowMenu(false); }} className="w-full px-4 py-2 text-left text-sm font-bold text-gray-700 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2">
              <PlayCircle size={16} /> Mark In Progress
            </button>
            <button onClick={() => { onUpdateStatus(request.id, 'Completed'); setShowMenu(false); }} className="w-full px-4 py-2 text-left text-sm font-bold text-gray-700 hover:bg-green-50 hover:text-green-600 flex items-center gap-2">
              <CheckCircle size={16} /> Mark Completed
            </button>
            <button onClick={() => { onCancel(request.id); setShowMenu(false); }} className="w-full px-4 py-2 text-left text-sm font-bold text-amber-600 hover:bg-amber-50 flex items-center gap-2">
              <X size={16} /> Cancel Request
            </button>
            <div className="my-1 border-t border-gray-50"></div>
            <button onClick={() => { onDelete(request.id); setShowMenu(false); }} className="w-full px-4 py-2 text-left text-sm font-bold text-red-500 hover:bg-red-50 flex items-center gap-2">
              <Trash2 size={16} /> Delete Request
            </button>
            <button onClick={() => setShowMenu(false)} className="w-full px-4 py-2 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2">
              <X size={16} /> Close Menu
            </button>
          </div>
        )}

        <div className="mt-4 md:mt-0 w-full text-right">
          {!isNew && (
            <div className="inline-block py-2"><StatusBadge status={request.status} /></div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- MAIN PAGE COMPONENT ---

interface SupportPageProps {
  broadcast: (type: string, data: any) => void;
}

export const SupportPage: React.FC<SupportPageProps> = ({ broadcast }) => {
  const [tickets, setTickets] = useState<EnhancedRequest[]>([]);

  // Use effect to sync with global requests
  React.useEffect(() => {
    // Initial load
    const initial = getGlobalRequests().map(t => ({
      ...t,
      history: (t as any).history || [{ status: t.status, timestamp: 'Entry Created' }]
    }));
    setTickets(initial);

    // Subscribe to changes
    const unsubscribe = subscribeToRequests((updated) => {
      setTickets(updated.map(t => ({
        ...t,
        history: (t as any).history || [{ status: t.status, timestamp: 'Entry Created' }]
      })));
    });
    return () => unsubscribe();
  }, []);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [filterPriority, setFilterPriority] = useState('All Priorities');
  const [filterType, setFilterType] = useState('All Types');
  const [alert, setAlert] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{ type: 'assign' | 'create'; req?: EnhancedRequest | null; isOpen: boolean }>({ type: 'create', isOpen: false });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const notify = (msg: string) => { setAlert(msg); setTimeout(() => setAlert(null), 3500); };

  // --- NEW HANDLER: EXCEL EXPORT (MULTIPLE SHEETS) ---
  const handleExportExcel = (targetTickets: EnhancedRequest[]) => {
    // 1. Prepare Main Sheet (Summary)
    const summaryData = targetTickets.map(t => ({
      'Request ID': t.requestId,
      'Student': t.user.name,
      'Details': t.user.details,
      'Category': t.category,
      'Status': t.status,
      'Priority': t.tag,
      'Partner': t.assignedPartnerName || 'Pending',
      'Submitted': t.submittedDate,
      'Description': t.description
    }));

    // 2. Prepare Audit Sheet (Full History)
    const auditData = targetTickets.flatMap(t =>
      (t.history || []).map(h => ({
        'Ticket ID': t.requestId,
        'Student': t.user.name,
        'Action': h.status,
        'Timestamp': h.timestamp
      }))
    );

    // 3. Create Workbook and Append Sheets
    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    const wsAudit = XLSX.utils.json_to_sheet(auditData);

    XLSX.utils.book_append_sheet(wb, wsSummary, "Support Summary");
    XLSX.utils.book_append_sheet(wb, wsAudit, "Audit Trail History");

    // 4. Trigger Download
    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Geniusup_Support_Report_${dateStr}.xlsx`);
    notify("Exported report successfully.");
  };

  // --- HANDLERS ---
  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };



  const handleBulkUpdate = (status: SupportRequest['status']) => {
    const updatedRequests = getGlobalRequests().map(t =>
      selectedIds.has(t.id)
        ? { ...t, status, history: [...((t as any).history || []), { status, timestamp: new Date().toLocaleTimeString() }] }
        : t
    );
    updateGlobalRequests(updatedRequests);
    broadcast('UPDATE_REQUESTS', updatedRequests);
    notify(`Bulk updated ${selectedIds.size} items to ${status}`);
    setSelectedIds(new Set());
  };

  const handleUpdateStatus = (id: string, status: SupportRequest['status']) => {
    const updatedRequests = getGlobalRequests().map(t =>
      t.id === id
        ? { ...t, status, history: [...((t as any).history || []), { status, timestamp: new Date().toLocaleTimeString() }] }
        : t
    );
    updateGlobalRequests(updatedRequests);
    broadcast('UPDATE_REQUESTS', updatedRequests);
    notify(`Status updated to ${status}`);
  };

  const handleCancelRequest = (id: string) => {
    if (window.confirm('Are you sure you want to cancel this request?')) {
      const updatedRequests = getGlobalRequests().map(t =>
        t.id === id
          ? { ...t, status: 'Cancelled', assignedPartnerName: undefined, history: [...((t as any).history || []), { status: 'Cancelled', timestamp: new Date().toLocaleTimeString() }] }
          : t
      );
      updateGlobalRequests(updatedRequests as SupportRequest[]);
      broadcast('UPDATE_REQUESTS', updatedRequests);
      notify(`Request cancelled.`);
    }
  };

  const performDelete = (ids: string[]) => {
    if (window.confirm('Are you sure you want to delete the selected request(s)? This action cannot be undone.')) {
      const updatedRequests = getGlobalRequests().filter(t => !ids.includes(t.id));
      updateGlobalRequests(updatedRequests);
      broadcast('UPDATE_REQUESTS', updatedRequests);
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        ids.forEach(id => newSet.delete(id));
        return newSet;
      });
      notify('Request(s) deleted successfully.');
    }
  };



  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      const matchesSearch = !searchQuery || t.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.requestId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'All Status' || t.status === filterStatus;
      const matchesPriority = filterPriority === 'All Priorities' || t.tag === filterPriority;
      const matchesType = filterType === 'All Types' || t.category.toLowerCase().includes(filterType.toLowerCase());
      return matchesSearch && matchesStatus && matchesPriority && matchesType;
    });
  }, [tickets, searchQuery, filterStatus, filterPriority, filterType]);

  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);
  const paginatedTickets = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTickets.slice(start, start + itemsPerPage);
  }, [filteredTickets, currentPage]);

  // Reset to first page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterPriority, filterType]);

  const allFilteredSelected = filteredTickets.length > 0 && filteredTickets.every(t => selectedIds.has(t.id));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      const next = new Set(selectedIds);
      filteredTickets.forEach(t => next.delete(t.id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      filteredTickets.forEach(t => next.add(t.id));
      setSelectedIds(next);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFilterStatus('All Status');
    setFilterPriority('All Priorities');
    setFilterType('All Types');
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && (
        <div className="fixed top-24 right-8 bg-blue-600 text-white px-6 py-3 rounded-xl shadow-2xl z-[150] animate-in slide-in-from-right duration-500 flex items-center gap-3">
          <CheckCircle2 size={18} />
          <p className="text-sm font-bold tracking-tight">{alert}</p>
        </div>
      )}

      <AssignModal
        isOpen={modalState.isOpen && modalState.type === 'assign'}
        category={modalState.req?.category || ''}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onAssign={(p) => {
          const status: any = 'Pending';
          const updatedRequests = getGlobalRequests().map(t => t.id === modalState.req?.id ? {
            ...t,
            status,
            assignedPartnerName: p.name,
            history: [...((t as any).history || []), { status: status as string, timestamp: new Date().toLocaleTimeString() }]
          } : t);
          updateGlobalRequests(updatedRequests as SupportRequest[]);
          broadcast('UPDATE_REQUESTS', updatedRequests);
          setModalState({ ...modalState, isOpen: false });
          notify(`Assigned to ${p.name}`);
        }}
      />

      <CreateRequestModal
        isOpen={modalState.isOpen && modalState.type === 'create'}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onCreate={(data) => {
          const newReq: SupportRequest = {
            id: `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            requestId: `REQ-24-${Math.floor(Math.random() * 900) + 100}`,
            user: { name: data.studentName, details: 'Manual Entry', image: '' },
            category: data.category,
            status: 'Open',
            description: data.description,
            submittedDate: 'Just Now',
            tag: 'Normal',
          };
          (newReq as any).history = [{ status: 'Open', timestamp: new Date().toLocaleTimeString() }];
          const updatedRequests = [newReq, ...getGlobalRequests()];
          updateGlobalRequests(updatedRequests);
          broadcast('UPDATE_REQUESTS', updatedRequests);
          notify("Request created.");
        }}
      />

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Support Requests</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage and monitor student support tickets across the platform</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {/* AMENDED: ADDED EXCEL EXPORT BUTTON */}
          <button
            onClick={() => handleExportExcel(filteredTickets)}
            className="flex items-center gap-2 px-4 py-2 border border-green-200 text-green-700 bg-green-50 rounded-lg text-sm font-bold hover:bg-green-100 transition-all active:scale-95"
          >
            <FileSpreadsheet size={16} /> Export Report
          </button>

          <button onClick={() => setModalState({ type: 'create', isOpen: true })} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 shadow-sm">
            <Plus size={16} /> Create Request
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Requests" value={tickets.length} icon={ClipboardList} color="blue" />
        <StatCard label="Open / Pending" value={tickets.filter(t => t.status === 'Open' || t.status === 'Pending').length} icon={Clock} color="orange" />
        <StatCard label="In Progress" value={tickets.filter(t => t.status === 'In Progress').length} icon={Loader2} color="blue" />
        <StatCard label="Completed" value={tickets.filter(t => t.status === 'Completed').length} icon={CheckCircle2} color="green" />
        <StatCard label="Urgent Alerts" value={tickets.filter(t => t.tag === 'Urgent').length} icon={AlertTriangle} color="red" />
      </div>

      {/* FILTERS */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-5">
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Keyword Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Student name..." className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium outline-none focus:bg-white focus:border-blue-500 transition-all" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-[1.5]">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Status</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none">
              <option>All Status</option><option>Open</option><option>Pending</option><option>In Progress</option><option>Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Priority</label>
            <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none">
              <option>All Priorities</option><option>Urgent</option><option>Normal</option><option>Wellness</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Type</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none">
              <option>All Types</option><option value="Academic">Academic</option><option value="Wellness">Wellness</option><option value="Technical">Technical</option><option value="Financial">Financial</option>
            </select>
          </div>
        </div>
        <div className="flex items-end"><button onClick={resetFilters} className="px-8 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-all shadow-sm">Reset</button></div>
      </div>

      {/* SELECT ALL TOOLBAR */}
      <div className="flex items-center gap-3 px-2 py-1">
        <button
          onClick={handleToggleSelectAll}
          className="flex items-center gap-2 group cursor-pointer"
        >
          <div className="text-gray-400 group-hover:text-blue-600 transition-colors">
            {allFilteredSelected ? <CheckSquare className="text-blue-600" size={20} /> : <Square size={20} />}
          </div>
          <span className="text-xs font-bold text-gray-500 group-hover:text-gray-700 uppercase tracking-widest">Select All Filtered</span>
        </button>
        {selectedIds.size > 0 && (
          <span className="text-[10px] font-black bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase">
            {selectedIds.size} Selected total
          </span>
        )}
      </div>

      {/* REQUEST LIST */}
      <div key={tickets.length} className="space-y-4 pb-4">
        {paginatedTickets.map(t => (
          <RequestItem
            key={t.id}
            request={t}
            isSelected={selectedIds.has(t.id)}
            onSelect={toggleSelect}
            onUpdateStatus={handleUpdateStatus}
            onAssign={(req) => setModalState({ type: 'assign', req, isOpen: true })}
            onDelete={(id) => performDelete([id])}
            onCancel={handleCancelRequest}
          />
        ))}
        {filteredTickets.length === 0 && (
          <div className="py-20 text-center bg-white rounded-xl border border-dashed border-gray-200 italic text-gray-400">No matching requests found.</div>
        )}
      </div>

      {/* PAGINATION CONTROLS */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-6 py-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
            Showing <span className="text-blue-600">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-blue-600">{Math.min(currentPage * itemsPerPage, filteredTickets.length)}</span> of <span className="text-blue-600">{filteredTickets.length}</span> Results
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg border transition-all ${currentPage === 1 ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-blue-300'}`}
            >
              <ChevronRight size={18} className="rotate-180" />
            </button>

            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i + 1}
                onClick={() => setCurrentPage(i + 1)}
                className={`w-10 h-10 rounded-lg font-black text-xs transition-all ${currentPage === i + 1 ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
              >
                {i + 1}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-lg border transition-all ${currentPage === totalPages ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-blue-300'}`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
      {/* BULK ACTION BAR */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-8 animate-in slide-in-from-bottom-10 z-[200] border border-white/10">
          <div className="flex items-center gap-3">
            <span className="bg-blue-600 px-3 py-1 rounded-full text-xs font-black">{selectedIds.size}</span>
            <p className="text-sm font-bold uppercase tracking-tight">Selected Items</p>
          </div>
          <div className="h-6 w-[1px] bg-slate-700"></div>
          <div className="flex gap-2">
            {/* AMENDED: ADDED EXPORT SELECTED TO BULK ACTIONS */}
            <button
              onClick={() => handleExportExcel(tickets.filter(t => selectedIds.has(t.id)))}
              className="px-4 py-2 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded-lg text-xs font-black transition-all flex items-center gap-2"
            >
              <Download size={14} /> EXPORT SELECTED
            </button>
            <button onClick={() => handleBulkUpdate('In Progress')} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-black transition-all">IN PROGRESS</button>
            <button onClick={() => handleBulkUpdate('Completed')} className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-black transition-all">MARK RESOLVED</button>
            <button onClick={() => performDelete(Array.from(selectedIds))} className="p-2 hover:text-red-400 transition-colors"><Trash2 size={20} /></button>
          </div>
        </div>
      )}
    </div>
  );
};