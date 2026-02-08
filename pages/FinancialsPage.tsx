import React, { useState, useMemo, useEffect } from 'react';
import {
    CreditCard,
    CheckCircle,
    Clock,
    Download,
    FileText,
    Filter,
    MoreVertical,
    ChevronRight,
    Search,
    X,
    MessageSquare,
    AlertTriangle,
    ChevronDown,
    LucideIcon
} from 'lucide-react';
import { SupportLog } from '../types';
import { getGlobalLogs, updateGlobalLogs, subscribeToLogs, addNotification } from '../utils/globalState';
import * as XLSX from 'xlsx';

interface CoordinatorFinancialsPageProps {
    navigateToMessages?: (recipientId: string, recipientType: 'student' | 'partner') => void;
}

interface Invoice {
    id: string;
    partnerName: string;
    partnerId: string;
    date: string;
    status: string;
    total: number;
    count: number;
    logs: SupportLog[];
}

export const FinancialsPage: React.FC<CoordinatorFinancialsPageProps> = ({ navigateToMessages }) => {
    const [logs, setLogs] = useState<SupportLog[]>(getGlobalLogs());
    const [filterStatus, setFilterStatus] = useState<'All' | 'Submitted' | 'Paid' | 'Rejected'>('Submitted');
    const [searchQuery, setSearchQuery] = useState('');
    const [showPaySuccess, setShowPaySuccess] = useState(false);
    const [expandedInvoice, setExpandedInvoice] = useState<string | null>(null);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = subscribeToLogs(updatedLogs => setLogs(updatedLogs));
        return () => unsubscribe();
    }, []);

    const invoices = useMemo(() => {
        const grouped: Record<string, Invoice> = {};

        logs.forEach((log: SupportLog) => {
            if (log.invoiceId) {
                if (!grouped[log.invoiceId]) {
                    grouped[log.invoiceId] = {
                        id: log.invoiceId,
                        partnerName: log.partnerName || 'Partner',
                        partnerId: log.partnerId || '',
                        date: log.date,
                        status: log.status,
                        total: 0,
                        count: 0,
                        logs: []
                    };
                }
                const inv = grouped[log.invoiceId];
                inv.total += log.cost || 0;
                inv.count += 1;
                inv.logs.push(log);

                if (log.status === 'Paid') inv.status = 'Paid';
                else if (log.status === 'Rejected') inv.status = 'Rejected';
                else if (log.status === 'Submitted' && inv.status !== 'Paid' && inv.status !== 'Rejected') inv.status = 'Submitted';
            }
        });

        return Object.values(grouped).filter((inv: Invoice) => {
            const matchesStatus = filterStatus === 'All' || inv.status === filterStatus;
            const matchesSearch = inv.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                inv.partnerName.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesStatus && matchesSearch;
        }).sort((a, b) => b.id.localeCompare(a.id));
    }, [logs, filterStatus, searchQuery]);

    const handleUpdateStatus = (invoiceId: string, newStatus: 'Paid' | 'Rejected') => {
        const paymentDate = newStatus === 'Paid' ? new Date().toISOString().split('T')[0] : undefined;
        const updatedLogs = logs.map((log: SupportLog) => {
            if (log.invoiceId === invoiceId) {
                return { ...log, status: newStatus, paymentDate };
            }
            return log;
        });

        updateGlobalLogs(updatedLogs);
        addNotification({
            type: 'status',
            title: `Invoice ${newStatus}`,
            message: `Your invoice ${invoiceId} has been ${newStatus.toLowerCase()}.`,
            link: '/reports',
            targetRole: 'partner'
        });

        if (newStatus === 'Paid') {
            setShowPaySuccess(true);
            setTimeout(() => setShowPaySuccess(false), 3000);
        }
        setOpenMenuId(null);
    };

    const handleExportInvoice = (invoiceId: string) => {
        const invoice = invoices.find((inv: Invoice) => inv.id === invoiceId);
        if (!invoice) return;
        const wb = XLSX.utils.book_new();
        const summaryData = [
            ['Invoice ID', invoice.id], ['Partner Name', invoice.partnerName], ['Date', invoice.date], ['Total', `R${invoice.total}`], ['Status', invoice.status]
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryData), 'Summary');
        const detailedData = [
            ['Date', 'Student', 'Summary', 'Cost'],
            ...invoice.logs.map((l: SupportLog) => [l.date, l.studentName, l.summary, `R${l.cost}`])
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detailedData), 'Details');
        XLSX.writeFile(wb, `${invoiceId}.xlsx`);
    };

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-8 animate-fade-in relative">
            {showPaySuccess && (
                <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50">
                    <div className="bg-green-600 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border-4 border-white animate-bounce-in">
                        <CheckCircle className="w-6 h-6" />
                        <span className="font-black text-lg">Payment Processed!</span>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Financials</h1>
                    <p className="text-gray-400 font-bold mt-1 uppercase text-[10px] tracking-widest">Review & Process Partner Payments</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="pl-9 pr-4 py-2 rounded-xl border border-gray-100 bg-white focus:ring-2 focus:ring-blue-500 outline-none w-48 transition-all text-sm font-bold"
                            value={searchQuery}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard label="Awaiting Review" value={`R${invoices.filter(i => i.status === 'Submitted').reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={Clock} color="orange" />
                <StatCard label="Paid (Monthly)" value={`R${invoices.filter(i => i.status === 'Paid').reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={CheckCircle} color="green" />
                <StatCard label="Total Invoiced" value={`R${invoices.reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={FileText} color="blue" />
            </div>

            <div className="flex border-b border-gray-100 gap-8">
                {['Submitted', 'Paid', 'Rejected', 'All'].map((s: any) => (
                    <button
                        key={s}
                        onClick={() => setFilterStatus(s)}
                        className={`pb-4 text-xs font-black uppercase tracking-widest transition-all border-b-2 
                        ${filterStatus === s ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        {s === 'Submitted' ? 'Pending' : s}
                    </button>
                ))}
            </div>

            <div className="space-y-4">
                {invoices.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-20 text-center">
                        <p className="text-gray-400 font-black uppercase tracking-widest text-sm">No Invoices Found</p>
                    </div>
                ) : (
                    invoices.map((inv: Invoice) => (
                        <div key={inv.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-xl transition-all group">
                            <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="flex items-center gap-4">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center 
                                        ${inv.status === 'Paid' ? 'bg-green-50 text-green-600' : inv.status === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                                        <FileText size={28} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-black text-gray-900 text-lg uppercase">{inv.id}</h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter border
                                                ${inv.status === 'Paid' ? 'bg-green-50 text-green-700 border-green-100' :
                                                    inv.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                                                        'bg-orange-50 text-orange-700 border-orange-100'}`}>
                                                {inv.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500 font-bold">{inv.partnerName} • {inv.count} logs • {inv.date}</p>
                                    </div>
                                </div>

                                <div className="flex flex-col md:items-end">
                                    <p className="text-3xl font-black text-gray-900 tracking-tight">R{inv.total.toLocaleString()}</p>
                                    <button
                                        onClick={() => setExpandedInvoice(expandedInvoice === inv.id ? null : inv.id)}
                                        className="text-[10px] font-black uppercase text-blue-600 hover:underline flex items-center gap-1 mt-1"
                                    >
                                        {expandedInvoice === inv.id ? 'Hide Details' : 'View full details'}
                                        {expandedInvoice === inv.id ? <X size={10} /> : <ChevronDown size={10} />}
                                    </button>
                                </div>

                                <div className="flex items-center gap-2">
                                    {inv.status === 'Submitted' && (
                                        <button
                                            onClick={() => handleUpdateStatus(inv.id, 'Paid')}
                                            className="px-6 py-3 rounded-xl bg-blue-600 text-white font-black text-xs hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95"
                                        >
                                            APPROVE & PAY
                                        </button>
                                    )}
                                    <div className="relative">
                                        <button
                                            onClick={() => setOpenMenuId(openMenuId === inv.id ? null : inv.id)}
                                            className="p-3 rounded-xl border border-gray-100 text-gray-400 hover:bg-gray-50 transition-colors"
                                        >
                                            <MoreVertical size={20} />
                                        </button>
                                        {openMenuId === inv.id && (
                                            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 z-50 animate-fade-in-up">
                                                <button onClick={() => handleExportInvoice(inv.id)} className="w-full text-left px-4 py-3 text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                    <Download size={14} className="text-gray-400" /> Export to XLSX
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (navigateToMessages && inv.partnerId) {
                                                            navigateToMessages(inv.partnerId, 'partner');
                                                        }
                                                        setOpenMenuId(null);
                                                    }}
                                                    className="w-full text-left px-4 py-3 text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                                >
                                                    <MessageSquare size={14} className="text-gray-400" /> Message Partner
                                                </button>
                                                {inv.status === 'Submitted' && (
                                                    <button onClick={() => handleUpdateStatus(inv.id, 'Rejected')} className="w-full text-left px-4 py-3 text-xs font-bold text-red-600 hover:bg-red-50 border-t border-gray-50 flex items-center gap-2">
                                                        <AlertTriangle size={14} /> Reject Invoice
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* EXPANDEABLE LOGS BREAKDOWN */}
                            {expandedInvoice === inv.id && (
                                <div className="bg-gray-50 p-6 border-t border-gray-100 animate-fade-in">
                                    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-gray-50 font-black uppercase text-gray-400 tracking-tighter border-b border-gray-100">
                                                <tr>
                                                    <th className="px-6 py-4">Date</th>
                                                    <th className="px-6 py-4">Student</th>
                                                    <th className="px-6 py-4">Type</th>
                                                    <th className="px-6 py-4">Work Summary</th>
                                                    <th className="px-6 py-4 text-right">Cost</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50 font-bold text-gray-600">
                                                {inv.logs.map((log: SupportLog, idx: number) => (
                                                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-6 py-4 whitespace-nowrap">{log.date}</td>
                                                        <td className="px-6 py-4 font-black text-gray-900">{log.studentName}</td>
                                                        <td className="px-6 py-4 text-gray-400 font-bold">{log.rateType}</td>
                                                        <td className="px-6 py-4 text-gray-500">{log.summary}</td>
                                                        <td className="px-6 py-4 text-right font-black text-gray-900">R{log.cost.toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

interface StatCardProps {
    label: string;
    value: string;
    icon: LucideIcon;
    color: 'blue' | 'green' | 'orange';
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, color }) => {
    const colors = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-green-50 text-green-600',
        orange: 'bg-orange-50 text-orange-600'
    };
    return (
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{label}</p>
                <h3 className="text-2xl font-black text-gray-900 mt-1">{value}</h3>
            </div>
            <div className={`w-12 h-12 rounded-2xl ${colors[color]} flex items-center justify-center`}>
                <Icon size={24} />
            </div>
        </div>
    );
};
export default FinancialsPage;
