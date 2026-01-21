import React, { useState } from 'react';
import { SupportRequest } from '../../types';

export const CreateRequestModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onCreate: (req: { studentName: string; category: SupportRequest['category']; description: string }) => void;
}> = ({ isOpen, onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    studentName: '',
    category: 'Academic Support Request' as SupportRequest['category'],
    description: ''
  });

  if (!isOpen) return null as any;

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
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white border border-gray-200 rounded-lg font-bold text-gray-500 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-all active:scale-95">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
