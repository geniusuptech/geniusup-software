import React, { useState, useEffect } from 'react';
import { Save, AlertCircle, CheckCircle } from 'lucide-react';
import { MOCK_STUDENTS } from '../../data'
import { SupportLog } from '../../types';

interface LogSupportProps {
  onAddLog: (log: SupportLog) => void;
  preSelectedStudentName?: string | null;
}

export const LogSupport: React.FC<LogSupportProps> = ({ onAddLog, preSelectedStudentName }) => {
  const [showSuccess, setShowSuccess] = useState(false);
  const [formData, setFormData] = useState({
    studentId: '',
    hours: '',
    summary: '',
    outcome: 'Same',
    rate: '250',
    totalCost: '',
  });

  // Effect to pre-select student if passed via props
  useEffect(() => {
    if (preSelectedStudentName) {
      const student = MOCK_STUDENTS.find(s => s.name === preSelectedStudentName);
      if (student) {
        setFormData(prev => ({ ...prev, studentId: student.id }));
      }
    }
  }, [preSelectedStudentName]);

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hours = e.target.value;
    const total = hours ? (parseFloat(hours) * parseFloat(formData.rate)).toString() : '';
    setFormData({ ...formData, hours, totalCost: total });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentId) {
        alert("Please select a student.");
        return;
    }
    const student = MOCK_STUDENTS.find(s => s.id === formData.studentId);
    
    if (student) {
      const newLog: SupportLog = {
        id: `log-${Date.now()}`,
        studentId: student.id,
        studentName: student.name,
        date: new Date().toISOString().split('T')[0],
        hours: parseFloat(formData.hours),
        summary: formData.summary,
        outcome: formData.outcome as 'Improved' | 'Same' | 'Declined',
        status: 'Pending',
        cost: parseFloat(formData.totalCost) || 0
      };

      onAddLog(newLog);
      setShowSuccess(true);
      
      // Reset form (keep student if it was pre-selected, or clear? Clear is safer)
      setFormData({
        studentId: '',
        hours: '',
        summary: '',
        outcome: 'Same',
        rate: '250',
        totalCost: '',
      });

      // Hide success message after 3s
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in relative">
       
       {/* Success Toast */}
       {showSuccess && (
        <div className="absolute top-0 left-0 right-0 z-50 flex justify-center -mt-16 animate-fade-in-up">
           <div className="bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2">
             <CheckCircle className="w-5 h-5" />
             <span className="font-semibold">Log Submitted & Invoice Updated!</span>
           </div>
        </div>
       )}

       <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-gray-900">Log Completed Support</h2>
        <p className="text-gray-500 text-sm">Record details of support sessions delivered to students.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Student Selection - Dynamic from Data.ts */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
            <div className="relative">
              <select 
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-gray-900 appearance-none"
                value={formData.studentId}
                onChange={(e) => setFormData({...formData, studentId: e.target.value})}
                required
              >
                <option value="">-- Select a student --</option>
                {MOCK_STUDENTS.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.name} ({student.university} - {student.program})
                  </option>
                ))}
              </select>
              {/* Custom arrow for consistent styling */}
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Hours */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours Delivered</label>
              <input 
                type="number" 
                step="0.5"
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-gray-900"
                placeholder="e.g. 1.5"
                value={formData.hours}
                onChange={handleHourChange}
                required
              />
            </div>
            
            {/* Outcome */}
             <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Outcome / Progress</label>
              <div className="relative">
                <select 
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-gray-900 appearance-none"
                  value={formData.outcome}
                  onChange={(e) => setFormData({...formData, outcome: e.target.value})}
                >
                  <option value="Improved">Improved</option>
                  <option value="Same">Same</option>
                  <option value="Declined">Declined</option>
                </select>
                 <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Support Delivered Summary</label>
            <textarea 
              rows={4}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-gray-900"
              placeholder="Briefly describe what was covered in the session..."
              value={formData.summary}
              onChange={(e) => setFormData({...formData, summary: e.target.value})}
              required
            />
          </div>

          {/* Costing Section */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-1 h-4 bg-blue-500 rounded-full mr-2"></span>
              Costing (Optional)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1 uppercase">Rate per Hour (R)</label>
                <input 
                  type="number" 
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-100 text-gray-500 cursor-not-allowed"
                  value={formData.rate}
                  readOnly
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1 uppercase">Total Cost (R)</label>
                <input 
                  type="number" 
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                  value={formData.totalCost}
                  placeholder="Calculated automatically"
                  onChange={(e) => setFormData({...formData, totalCost: e.target.value})}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3">
            <button 
              type="button" 
              className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              onClick={() => setFormData({ studentId: '', hours: '', summary: '', outcome: 'Same', rate: '250', totalCost: '' })}
            >
              Reset
            </button>
            <button 
              type="submit" 
              className="px-6 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-sm flex items-center transition-colors"
            >
              <Save className="w-4 h-4 mr-2" />
              Submit Log
            </button>
          </div>
        </form>
      </div>

      <div className="flex items-start gap-3 p-4 bg-blue-50 text-blue-800 rounded-lg text-sm border border-blue-100">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p>
          <strong>Note:</strong> Logging is always required for payment processing. Logs submitted after the 25th will be processed in the following month's cycle.
        </p>
      </div>
    </div>
  );
};