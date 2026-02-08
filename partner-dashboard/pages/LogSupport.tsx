import * as React from 'react';
import {
  Clock,
  User,
  FileText,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronRight,
  Search,
  Tag,
  DollarSign
} from 'lucide-react';
import { SupportLog, Student, Partner, PartnerRateSettings, SupportRequest } from '../../types';
import { getGlobalStudents, updateGlobalLogs, getGlobalLogs, getGlobalRequests } from '../../utils/globalState';

interface LogSupportProps {
  preSelectedStudentName?: string | null;
  partner: Partner;
  partnerRateSettings: PartnerRateSettings;
}

export const LogSupport: React.FC<LogSupportProps> = ({ preSelectedStudentName, partner, partnerRateSettings }) => {
  // Filter students based on current assignments to this partner
  const allRequests = getGlobalRequests();
  const assignedStudentNames = React.useMemo(() => {
    return new Set(
      allRequests
        .filter(r => r.assignedPartnerName === partner.name)
        .map(r => r.user.name)
    );
  }, [allRequests, partner.name]);

  const students = React.useMemo(() => {
    return getGlobalStudents().filter(s => assignedStudentNames.has(s.name));
  }, [assignedStudentNames]);

  const [selectedStudent, setSelectedStudent] = React.useState<Student | null>(
    preSelectedStudentName ? students.find(s => s.name === preSelectedStudentName) || null : null
  );
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showSuccess, setShowSuccess] = React.useState(false);

  const [formData, setFormData] = React.useState({
    summary: '',
    date: new Date().toISOString().split('T')[0],
    amount: '',
    rateType: 'Per Session' as 'Per Hour' | 'Per Session' | 'Per Student'
  });

  const filteredStudents = React.useMemo(() => {
    return students.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [students, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !formData.summary) return;

    setIsSubmitting(true);
    const finalCost = Number(formData.amount);

    const newLog: SupportLog = {
      id: `LOG-${Date.now()}`,
      requestId: 'N/A',
      studentId: selectedStudent.id,
      studentName: selectedStudent.name,
      partnerId: partner.id,
      partnerName: partner.name,
      cost: finalCost,
      rateType: formData.rateType,
      status: 'Pending',
      date: formData.date,
      summary: formData.summary
    };

    const currentLogs = getGlobalLogs();
    updateGlobalLogs([newLog, ...currentLogs]);

    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
      setFormData({ summary: '', date: new Date().toISOString().split('T')[0], amount: '', rateType: 'Per Session' });
      setSelectedStudent(null);
      setTimeout(() => setShowSuccess(false), 3000);
    }, 800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <header className="text-center space-y-2">
        <h1 className="text-4xl font-black text-gray-900 tracking-tight">Support Log</h1>
        <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest">Keep it effective. Log your impact.</p>
      </header>

      {showSuccess && (
        <div className="bg-green-600 text-white p-6 rounded-3xl shadow-xl flex items-center gap-4 border-4 border-white animate-bounce-in">
          <CheckCircle2 className="w-8 h-8" />
          <div>
            <p className="font-black uppercase tracking-widest text-sm">Log Recorded</p>
            <p className="text-xs font-bold opacity-90">Your session has been successfully added to financials.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
        {/* PART 1: STUDENT SELECTION */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-sm space-y-6 flex flex-col">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Student</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
              <input
                type="text"
                placeholder="Find student..."
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white outline-none transition-all font-bold text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[400px] space-y-1 pr-2 custom-scrollbar">
            {filteredStudents.map(student => (
              <button
                key={student.id}
                onClick={() => setSelectedStudent(student)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all 
                                ${selectedStudent?.id === student.id ? 'bg-blue-600 text-white border-blue-600 shadow-lg' : 'bg-white text-gray-700 border-gray-50 hover:border-gray-100'}`}
              >
                <div className="flex items-center gap-3">
                  <img src={student.avatar} className="w-10 h-10 rounded-xl" />
                  <div className="text-left">
                    <p className="font-black text-sm">{student.name}</p>
                    <p className={`text-[10px] font-bold ${selectedStudent?.id === student.id ? 'text-blue-100' : 'text-gray-400'}`}>{student.university}</p>
                  </div>
                </div>
                <ChevronRight size={16} className={selectedStudent?.id === student.id ? 'opacity-100' : 'opacity-20'} />
              </button>
            ))}
          </div>
        </div>

        {/* PART 2: LOG DETAILS */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-sm flex flex-col">
          <form onSubmit={handleSubmit} className="space-y-6 flex-1 flex flex-col">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1"><Calendar size={12} /> Date</label>
                <input
                  type="date"
                  className="w-full px-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white outline-none transition-all font-bold text-sm"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1"><Tag size={12} /> Rate Type</label>
                <select
                  className="w-full px-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white outline-none transition-all font-bold text-sm appearance-none cursor-pointer"
                  value={formData.rateType}
                  onChange={(e) => setFormData({ ...formData, rateType: e.target.value as any })}
                  required
                >
                  <option value="Per Session">Per Session</option>
                  <option value="Per Hour">Per Hour</option>
                  <option value="Per Student">Per Student</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 flex-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1"><FileText size={12} /> Summary</label>
              <textarea
                placeholder="Brief summary of work done..."
                className="w-full px-4 py-4 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white outline-none transition-all font-bold text-sm min-h-[120px] resize-none"
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1"><DollarSign size={12} /> Amount (R)</label>
              <input
                type="number"
                placeholder="Enter amount..."
                className="w-full px-4 py-4 rounded-2xl border border-blue-100 bg-blue-50/30 focus:bg-white outline-none transition-all font-black text-xl text-blue-900"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>

            {selectedStudent && formData.amount && (
              <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800 animate-fade-in shadow-2xl">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Final Session Cost</p>
                <h3 className="text-3xl font-black text-white mt-1">
                  R{Number(formData.amount).toLocaleString()}
                </h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter mt-1">Logged as {formData.rateType} for {selectedStudent.name}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedStudent || !formData.summary || !formData.amount || isSubmitting}
              className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all 
                            ${!selectedStudent || !formData.summary || !formData.amount || isSubmitting
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95'}`}
            >
              {isSubmitting ? 'Recording...' : 'Record Support'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
