import React, { useState, useMemo, useEffect } from 'react';
import {
    CreditCard,
    CheckCircle,
    Clock,
    Download,
    FileText,
    Filter,
    ChevronRight,
    Search,
    MessageSquare,
    AlertTriangle,
    ChevronDown,
    LucideIcon,
    Trash2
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
    const [sortBy, setSortBy] = useState<'date-new' | 'date-old' | 'amount-high' | 'amount-low' | 'partner-az' | 'partner-za'>('date-new');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [dateFilter, setDateFilter] = useState<'all' | 'week' | 'month'>('all');
    const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);

    useEffect(() => {
        const unsubscribe = subscribeToLogs(updatedLogs => setLogs(updatedLogs));
        return () => unsubscribe();
    }, []);

    const { allInvoices, paginatedInvoices, totalPages } = useMemo(() => {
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

        let filtered = Object.values(grouped).filter((inv: Invoice) => {
            const matchesStatus = filterStatus === 'All' || inv.status === filterStatus;
            const matchesSearch = inv.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                inv.partnerName.toLowerCase().includes(searchQuery.toLowerCase());

            // Date filtering
            let matchesDate = true;
            if (dateFilter !== 'all') {
                const invoiceDate = new Date(inv.date);
                const now = new Date();
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

                if (dateFilter === 'week') {
                    matchesDate = invoiceDate >= weekAgo;
                } else if (dateFilter === 'month') {
                    matchesDate = invoiceDate >= monthAgo;
                }
            }

            return matchesStatus && matchesSearch && matchesDate;
        });

        // Apply sorting
        const sorted = [...filtered].sort((a, b) => {
            switch (sortBy) {
                case 'date-new':
                    return new Date(b.date).getTime() - new Date(a.date).getTime();
                case 'date-old':
                    return new Date(a.date).getTime() - new Date(b.date).getTime();
                case 'amount-high':
                    return b.total - a.total;
                case 'amount-low':
                    return a.total - b.total;
                case 'partner-az':
                    return a.partnerName.localeCompare(b.partnerName);
                case 'partner-za':
                    return b.partnerName.localeCompare(a.partnerName);
                default:
                    return 0;
            }
        });

        // Calculate pagination
        const totalPages = Math.ceil(sorted.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const paginated = sorted.slice(startIndex, endIndex);

        return { allInvoices: sorted, paginatedInvoices: paginated, totalPages };
    }, [logs, filterStatus, searchQuery, sortBy, currentPage, itemsPerPage, dateFilter]);

    const handleUpdateStatus = (invoiceId: string, newStatus: 'Paid' | 'Rejected' | 'Submitted') => {
        const paymentDate = newStatus === 'Paid' ? new Date().toISOString().split('T')[0] : undefined;
        const updatedLogs = logs.map((log: SupportLog) => {
            if (log.invoiceId === invoiceId) {
                return { ...log, status: newStatus, paymentDate };
            }
            return log;
        });

        updateGlobalLogs(updatedLogs);

        const notificationMessage = newStatus === 'Submitted'
            ? `Your invoice ${invoiceId} has been re-approved and is under review.`
            : `Your invoice ${invoiceId} has been ${newStatus.toLowerCase()}.`;

        addNotification({
            type: 'status',
            title: `Invoice ${newStatus === 'Submitted' ? 'Re-approved' : newStatus}`,
            message: notificationMessage,
            link: '/reports',
            targetRole: 'partner'
        });

        if (newStatus === 'Paid') {
            setShowPaySuccess(true);
            setTimeout(() => setShowPaySuccess(false), 3000);
        }
    };

    const handleDeleteInvoices = (ids: string[]) => {
        if (!window.confirm(`Are you sure you want to permanently delete ${ids.length} invoice(s) and ALL associated session logs? This cannot be undone.`)) {
            return;
        }

        // Filter out ANY logs that belong to these invoices
        const updatedLogs = logs.filter(log => !log.invoiceId || !ids.includes(log.invoiceId));
        updateGlobalLogs(updatedLogs);
        setSelectedInvoices([]);

        // Notify partners if possible (optional but good practice)
        ids.forEach(id => {
            addNotification({
                type: 'system',
                title: 'Invoice Deleted',
                message: `Invoice ${id} and its associated logs have been permanently removed by the coordinator.`,
                link: '/reports',
                targetRole: 'partner'
            });
        });
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedInvoices(paginatedInvoices.map(inv => inv.id));
        } else {
            setSelectedInvoices([]);
        }
    };

    const handleSelectInvoice = (id: string) => {
        setSelectedInvoices(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleExportInvoice = (invoiceId: string) => {
        const invoice = allInvoices.find((inv: Invoice) => inv.id === invoiceId);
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
                        <select
                            value={dateFilter}
                            onChange={(e) => {
                                setDateFilter(e.target.value as any);
                                setCurrentPage(1);
                            }}
                            className="px-4 py-2 rounded-xl border border-gray-100 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-gray-700 cursor-pointer appearance-none pr-10"
                        >
                            <option value="all">All Time</option>
                            <option value="week">Last 7 Days</option>
                            <option value="month">Last 30 Days</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>
                    <div className="relative">
                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value as any);
                                setCurrentPage(1); // Reset to first page on sort change
                            }}
                            className="px-4 py-2 rounded-xl border border-gray-100 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-gray-700 cursor-pointer appearance-none pr-10"
                        >
                            <option value="date-new">Newest First</option>
                            <option value="date-old">Oldest First</option>
                            <option value="amount-high">Highest Amount</option>
                            <option value="amount-low">Lowest Amount</option>
                            <option value="partner-az">Partner A-Z</option>
                            <option value="partner-za">Partner Z-A</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="pl-9 pr-4 py-2 rounded-xl border border-gray-100 bg-white focus:ring-2 focus:ring-blue-500 outline-none w-48 transition-all text-sm font-bold"
                            value={searchQuery}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                setSearchQuery(e.target.value);
                                setCurrentPage(1); // Reset to first page on search
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard label="Awaiting Review" value={`R${allInvoices.filter(i => i.status === 'Submitted').reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={Clock} color="orange" />
                <StatCard label="Paid (Monthly)" value={`R${allInvoices.filter(i => i.status === 'Paid').reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={CheckCircle} color="green" />
                <StatCard label="Total Invoiced" value={`R${allInvoices.reduce((a, b) => a + b.total, 0).toLocaleString()}`} icon={FileText} color="blue" />
            </div>

            <div className="flex border-b border-gray-100 gap-8 justify-between items-center">
                <div className="flex gap-8">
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

                {selectedInvoices.length > 0 && (
                    <div className="pb-4 animate-fade-in">
                        <button
                            onClick={() => handleDeleteInvoices(selectedInvoices)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-100 hover:bg-red-100 transition-all shadow-sm"
                        >
                            <Trash2 size={14} />
                            Delete Selected ({selectedInvoices.length})
                        </button>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2 px-4">
                <input
                    type="checkbox"
                    checked={selectedInvoices.length === paginatedInvoices.length && paginatedInvoices.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select All Invoices on Page</span>
            </div>

            <div className="space-y-4">
                {paginatedInvoices.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-20 text-center">
                        <p className="text-gray-400 font-black uppercase tracking-widest text-sm">No Invoices Found</p>
                    </div>
                ) : (
                    paginatedInvoices.map((inv: Invoice) => (
                        <div key={inv.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-xl transition-all group">
                            <div
                                className="p-6 cursor-pointer"
                                onClick={() => setExpandedInvoice(expandedInvoice === inv.id ? null : inv.id)}
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={selectedInvoices.includes(inv.id)}
                                                onChange={() => handleSelectInvoice(inv.id)}
                                                className="w-5 h-5 rounded-lg border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all hover:scale-110"
                                            />
                                        </div>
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

                                    <div className="flex items-center gap-4">
                                        <div className="flex flex-col items-end">
                                            <p className="text-3xl font-black text-gray-900 tracking-tight">R{inv.total.toLocaleString()}</p>
                                            <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mt-1">
                                                {expandedInvoice === inv.id ? 'Click to hide' : 'Click to expand'}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={() => handleExportInvoice(inv.id)}
                                                className="p-3 rounded-xl border border-gray-100 text-gray-600 hover:bg-gray-50 hover:border-gray-200 transition-all"
                                                title="Export to XLSX"
                                            >
                                                <Download size={20} />
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if (navigateToMessages && inv.partnerId) {
                                                        navigateToMessages(inv.partnerId, 'partner');
                                                    }
                                                }}
                                                className="p-3 rounded-xl border border-gray-100 text-gray-600 hover:bg-gray-50 hover:border-gray-200 transition-all"
                                                title="Message Partner"
                                            >
                                                <MessageSquare size={20} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteInvoices([inv.id])}
                                                className="p-3 rounded-xl border border-red-50 text-red-400 hover:bg-red-50 hover:text-red-600 transition-all opacity-0 group-hover:opacity-100"
                                                title="Delete Invoice"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                            {inv.status === 'Submitted' && (
                                                <>
                                                    <button
                                                        onClick={() => handleUpdateStatus(inv.id, 'Paid')}
                                                        className="px-6 py-3 rounded-xl bg-blue-600 text-white font-black text-xs hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95"
                                                    >
                                                        APPROVE & PAY
                                                    </button>
                                                    <button
                                                        onClick={() => handleUpdateStatus(inv.id, 'Rejected')}
                                                        className="p-3 rounded-xl border border-red-100 text-red-600 hover:bg-red-50 transition-all"
                                                        title="Reject Invoice"
                                                    >
                                                        <AlertTriangle size={20} />
                                                    </button>
                                                </>
                                            )}
                                            {inv.status === 'Rejected' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(inv.id, 'Submitted')}
                                                    className="px-6 py-3 rounded-xl bg-green-600 text-white font-black text-xs hover:bg-green-700 shadow-lg shadow-green-100 transition-all active:scale-95"
                                                >
                                                    RE-APPROVE
                                                </button>
                                            )}
                                        </div>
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

            {/* PAGINATION CONTROLS */}
            {allInvoices.length > 0 && (
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-8">
                    <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-gray-600">
                            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, allInvoices.length)} of {allInvoices.length} invoices
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 rounded-xl border border-gray-100 text-gray-700 font-bold text-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                        >
                            Previous
                        </button>

                        <div className="flex items-center gap-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                                // Show first page, last page, current page, and pages around current
                                if (
                                    page === 1 ||
                                    page === totalPages ||
                                    (page >= currentPage - 1 && page <= currentPage + 1)
                                ) {
                                    return (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`w-10 h-10 rounded-xl font-black text-sm transition-all ${currentPage === page
                                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                                                : 'border border-gray-100 text-gray-700 hover:bg-gray-50'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    );
                                } else if (
                                    page === currentPage - 2 ||
                                    page === currentPage + 2
                                ) {
                                    return <span key={page} className="text-gray-400 px-2">...</span>;
                                }
                                return null;
                            })}
                        </div>

                        <button
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 rounded-xl border border-gray-100 text-gray-700 font-bold text-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                        >
                            Next
                        </button>

                        <select
                            value={itemsPerPage}
                            onChange={(e) => {
                                setItemsPerPage(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            className="ml-4 px-4 py-2 rounded-xl border border-gray-100 bg-white text-sm font-bold text-gray-700 cursor-pointer"
                        >
                            <option value={5}>5 per page</option>
                            <option value={10}>10 per page</option>
                            <option value={20}>20 per page</option>
                            <option value={50}>50 per page</option>
                        </select>
                    </div>
                </div>
            )}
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
