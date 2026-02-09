import * as React from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  Filter,
  ArrowUpRight,
  Search,
  Download,
  CreditCard,
  Pencil,
  X as CloseIcon
} from 'lucide-react';
import { Partner, SupportLog } from '../../types';
import { getGlobalLogs, subscribeToLogs, updateGlobalLogs, addNotification } from '../../utils/globalState';

interface ReportsProps {
  partner: Partner;
}

export const Reports: React.FC<ReportsProps> = ({ partner }) => {
  const [localLogs, setLocalLogs] = React.useState<SupportLog[]>(getGlobalLogs());
  const [activeTab, setActiveTab] = React.useState<'active' | 'ready' | 'history'>('active');
  const [showSuccess, setShowSuccess] = React.useState(false);
  const [editingLog, setEditingLog] = React.useState<SupportLog | null>(null);

  React.useEffect(() => {
    const unsubscribe = subscribeToLogs((updatedLogs) => setLocalLogs(updatedLogs));
    return () => unsubscribe();
  }, []);

  const partnerLogs = React.useMemo(() => {
    return localLogs.filter(l => l.partnerId === partner.id);
  }, [localLogs, partner.id]);

  const activeSessions = React.useMemo(() => partnerLogs.filter(l => l.status === 'Pending' || l.status === 'Submitted'), [partnerLogs]);
  const readyToSubmit = React.useMemo(() => partnerLogs.filter(l => l.status === 'Pending'), [partnerLogs]);

  const historyInvoices = React.useMemo(() => {
    const grouped: Record<string, { id: string, total: number, date: string, status: string, count: number }> = {};
    partnerLogs.forEach(l => {
      if (l.invoiceId) {
        if (!grouped[l.invoiceId]) {
          grouped[l.invoiceId] = { id: l.invoiceId, total: 0, date: l.date, status: l.status, count: 0 };
        }
        grouped[l.invoiceId].total += l.cost || 0;
        grouped[l.invoiceId].count += 1;
        // If any part is Paid, show Paid (simulated simplification)
        if (l.status === 'Paid') grouped[l.invoiceId].status = 'Paid';
        else if (l.status === 'Rejected') grouped[l.invoiceId].status = 'Rejected';
        else if (l.status === 'Submitted' && grouped[l.invoiceId].status !== 'Paid' && grouped[l.invoiceId].status !== 'Rejected') grouped[l.invoiceId].status = 'Submitted';
      }
    });
    return Object.values(grouped).sort((a, b) => b.id.localeCompare(a.id));
  }, [partnerLogs]);

  const handleSubmitInvoice = () => {
    if (readyToSubmit.length === 0) return;
    const invoiceId = `INV-${Date.now().toString().slice(-6)}`;
    const updatedLogs = localLogs.map(l => {
      if (l.partnerId === partner.id && l.status === 'Pending') {
        return { ...l, status: 'Submitted' as const, invoiceId };
      }
      return l;
    });
    updateGlobalLogs(updatedLogs);
    setShowSuccess(true);
    addNotification({
      type: 'status',
      title: 'Invoice Submitted',
      message: `Invoice ${invoiceId} has been sent for review.`,
      link: '/reports',
      targetRole: 'partner'
    });
    addNotification({
      type: 'request',
      title: 'New Invoice Received',
      message: `${partner.name} submitted invoice ${invoiceId}`,
      link: '/financials',
      targetRole: 'coordinator'
    });
    setTimeout(() => {
      setShowSuccess(false);
      setActiveTab('history');
    }, 2000);
  };

  const handleUpdateLog = (updated: SupportLog) => {
    const updatedGlobal = localLogs.map(l => l.id === updated.id ? updated : l);
    updateGlobalLogs(updatedGlobal);
    setEditingLog(null);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Financial Hub</h1>
          <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest mt-1">Manage earnings & submissions</p>
        </div>
        <div className="flex gap-4">
          <StatBox label="Total Earnings" value={`R${historyInvoices.filter(i => i.status === 'Paid').reduce((a, b) => a + b.total, 0).toLocaleString()}`} />
          <StatBox label="Pending" value={`R${partnerLogs.filter(l => l.status === 'Pending' || l.status === 'Submitted').reduce((a, b) => a + (b.cost || 0), 0).toLocaleString()}`} />
        </div>
      </header>

      {showSuccess && (
        <div className="bg-blue-600 text-white p-6 rounded-3xl shadow-xl flex items-center gap-4 border-4 border-white animate-bounce-in">
          <CheckCircle2 size={32} />
          <div>
            <p className="font-black uppercase tracking-widest text-sm">Submission Successful</p>
            <p className="text-xs font-bold opacity-90">Your invoice has been sent to the coordinator.</p>
          </div>
        </div>
      )}

      <div className="flex border-b border-gray-100 gap-8">
        <TabButton active={activeTab === 'active'} onClick={() => setActiveTab('active')} label="Active Sessions" count={activeSessions.length} />
        <TabButton active={activeTab === 'ready'} onClick={() => setActiveTab('ready')} label="Ready to Submit" count={readyToSubmit.length} />
        <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} label="Invoice History" count={historyInvoices.length} />
      </div>

      <div className="bg-white rounded-3xl border border-gray-50 shadow-sm overflow-hidden">
        {activeTab === 'active' && <SimpleTable logs={activeSessions} hideCost={false} onEdit={setEditingLog} />}

        {activeTab === 'ready' && (
          <div className="p-8 space-y-8">
            {readyToSubmit.length > 0 ? (
              <>
                <div className="flex items-center justify-between p-8 bg-blue-50 rounded-3xl border border-blue-100">
                  <div>
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Total Amount</p>
                    <h2 className="text-4xl font-black text-blue-900 mt-1">R{readyToSubmit.reduce((a, b) => a + (b.cost || 0), 0).toLocaleString()}</h2>
                  </div>
                  <button
                    onClick={handleSubmitInvoice}
                    className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all active:scale-95"
                  >
                    Generate Invoice
                  </button>
                </div>
                <SimpleTable logs={readyToSubmit} hideCost={false} onEdit={setEditingLog} />
              </>
            ) : (
              <EmptyState label="Everything is submitted" />
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="p-0">
            {historyInvoices.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/50 text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-100">
                  <tr>
                    <th className="px-8 py-4">Invoice ID</th>
                    <th className="px-8 py-4">Date</th>
                    <th className="px-8 py-4">Status</th>
                    <th className="px-8 py-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {historyInvoices.map(inv => (
                    <tr key={inv.id} className="group hover:bg-gray-50 transition-colors cursor-pointer">
                      <td className="px-8 py-6 font-black text-gray-900">{inv.id}</td>
                      <td className="px-8 py-6 text-gray-500 font-bold">{inv.date}</td>
                      <td className="px-8 py-6">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border
                                                     ${inv.status === 'Paid' ? 'bg-green-50 text-green-700 border-green-100' :
                            inv.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                              'bg-orange-50 text-orange-700 border-orange-100'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right font-black text-gray-900 text-lg">R{inv.total.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-20 text-center"><EmptyState label="No invoice history" /></div>
            )}
          </div>
        )}
      </div>

      <EditLogModal
        log={editingLog}
        isOpen={!!editingLog}
        onClose={() => setEditingLog(null)}
        onSave={handleUpdateLog}
      />
    </div>
  );
};

const EditLogModal: React.FC<{
  log: SupportLog | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: SupportLog) => void;
}> = ({ log, isOpen, onClose, onSave }) => {
  const [formData, setFormData] = React.useState<Partial<SupportLog>>({});

  React.useEffect(() => {
    if (log) setFormData({ ...log });
  }, [log]);

  if (!isOpen || !log) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-[40px] w-full max-w-lg shadow-2xl p-10 animate-in zoom-in-95 duration-300 border-8 border-gray-50 relative">
        <button onClick={onClose} className="absolute top-8 right-8 text-gray-300 hover:text-gray-900 transition-colors">
          <CloseIcon size={24} />
        </button>

        <h3 className="text-3xl font-black text-gray-900 mb-8 tracking-tight">Edit Session Log</h3>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Student Name</label>
              <input
                type="text"
                value={formData.studentName || ''}
                onChange={e => setFormData({ ...formData, studentName: e.target.value })}
                className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl text-sm font-bold text-gray-900 focus:border-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Amount (R)</label>
              <input
                type="number"
                value={formData.cost || 0}
                onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl text-sm font-bold text-gray-900 focus:border-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Rate Type</label>
            <select
              value={formData.rateType || ''}
              onChange={e => setFormData({ ...formData, rateType: e.target.value as any })}
              className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl text-sm font-bold text-gray-900 focus:border-blue-500 focus:bg-white outline-none transition-all cursor-pointer"
            >
              <option value="Per Hour">Per Hour</option>
              <option value="Per Session">Per Session</option>
              <option value="Per Student">Per Student</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Notes / Summary</label>
            <textarea
              value={formData.summary || ''}
              onChange={e => setFormData({ ...formData, summary: e.target.value })}
              className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl text-sm font-bold text-gray-900 h-32 focus:border-blue-500 focus:bg-white outline-none transition-all resize-none"
              placeholder="What did you cover?"
            />
          </div>

          <div className="flex gap-4 pt-6">
            <button
              onClick={onClose}
              className="flex-1 py-4 bg-gray-50 rounded-2xl font-black text-xs text-gray-400 uppercase tracking-widest hover:bg-gray-100 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={() => onSave({ ...log, ...formData } as SupportLog)}
              className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all active:scale-95"
            >
              Save Updates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatBox = ({ label, value }: any) => (
  <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm min-w-[160px]">
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{label}</p>
    <p className="text-xl font-black text-gray-900 mt-1">{value}</p>
  </div>
);

const TabButton = ({ active, onClick, label, count }: any) => (
  <button
    onClick={onClick}
    className={`pb-4 text-xs font-black uppercase tracking-widest transition-all border-b-2 flex items-center gap-2
        ${active ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
  >
    {label}
    {count > 0 && <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${active ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>{count}</span>}
  </button>
);

const SimpleTable = ({ logs, hideCost, onEdit }: { logs: SupportLog[], hideCost: boolean, onEdit?: (log: SupportLog) => void }) => (
  <table className="w-full text-left text-sm">
    <thead className="bg-gray-50/50 text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-100">
      <tr>
        <th className="px-8 py-4">Date</th>
        <th className="px-8 py-4">Student</th>
        <th className="px-8 py-4">Type</th>
        {!hideCost && <th className="px-8 py-4 text-right">Cost</th>}
        {onEdit && <th className="px-8 py-4 w-10"></th>}
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-50">
      {logs.map((log, idx) => (
        <tr key={idx} className="group hover:bg-gray-50 transition-colors">
          <td className="px-8 py-5 text-gray-500 font-bold">{log.date}</td>
          <td className="px-8 py-5 font-black text-gray-900">{log.studentName}</td>
          <td className="px-8 py-5 text-gray-400 font-bold">{log.rateType}</td>
          {!hideCost && <td className="px-8 py-5 text-right font-black text-gray-900">R{(log.cost || 0).toLocaleString()}</td>}
          {onEdit && (
            <td className="px-4 py-5">
              <button
                onClick={() => onEdit(log)}
                className="p-2 text-gray-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                title="Edit Log"
              >
                <Pencil size={18} />
              </button>
            </td>
          )}
        </tr>
      ))}
      {logs.length === 0 && (
        <tr><td colSpan={onEdit ? 5 : 4} className="px-8 py-20 text-center"><EmptyState label="No sessions found" /></td></tr>
      )}
    </tbody>
  </table>
);

const EmptyState = ({ label }: any) => (
  <div className="flex flex-col items-center justify-center space-y-2 opacity-30 py-10">
    <CreditCard size={48} />
    <p className="font-black uppercase tracking-widest text-xs">{label}</p>
  </div>
);