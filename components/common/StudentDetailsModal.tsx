import React from 'react';
import { MessageSquare, Handshake, X } from 'lucide-react';
import { getRiskLevel } from '../utils/studentUtils';

interface StudentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: any; // Type with full student details
  navigateToMessages: (recipientId: string, recipientType: 'student' | 'partner') => void;
  onAssign: (student: any) => void;
}

export const StudentDetailsModal: React.FC<StudentDetailsModalProps> = ({
  isOpen,
  onClose,
  student,
  navigateToMessages,
  onAssign,
}) => {
  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
            <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">Student Intelligence</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20}/></button>
        </div>
        <div className="p-8 space-y-8">
           <div className="flex items-center gap-6">
              <img 
                src={student.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=0284c7&color=fff&bold=true`} 
                className="w-24 h-24 rounded-[2rem] border-4 border-white shadow-xl object-cover" 
              />
              <div>
                <p className="font-black text-2xl text-gray-900 tracking-tight leading-none">{student.name}</p>
                <p className="text-sm text-blue-600 font-bold mt-2 uppercase tracking-widest">{student.university}</p>
              </div>
           </div>
           <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">GPA Performance</p>
                <p className="text-3xl text-blue-600">{student.gpa}%</p>
              </div>
              <div className={`p-4 rounded-2xl border ${student.risk === 'Safe' ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Risk Status</p>
                <p className={`text-xl font-black ${student.risk === 'Safe' ? 'text-green-700' : 'text-red-700'}`}>{student.risk}</p>
              </div>
           </div>
           <div className="space-y-3 pt-4">
             <button 
               onClick={() => { onClose(); navigateToMessages(student.id, 'student'); }} 
               className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg flex items-center justify-center gap-3 active:scale-[0.98]"
             >
                <MessageSquare size={18} strokeWidth={3} /> Start Intervention
             </button>
             <button 
               onClick={() => { onClose(); onAssign(student); }} 
               className="w-full py-4 bg-white text-slate-700 border-2 border-slate-100 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
             >
                <Handshake size={18} strokeWidth={3} /> Assign to Partner
             </button>
           </div>
        </div>
      </div>
    </div>
  );
};