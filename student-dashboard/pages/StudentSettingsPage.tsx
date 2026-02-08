import React, { useState } from 'react';
import { 
  Save, Camera, CheckCircle2
} from 'lucide-react';
import { motion } from 'framer-motion';

export const StudentSettingsPage: React.FC = () => {
  const [alert, setAlert] = useState<string | null>(null);

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="p-8 max-w-5xl mx-auto space-y-6 pb-20"
    >
      {/* Success Toast */}
      {alert && (
        <div className="fixed top-24 right-8 bg-blue-600 text-white px-6 py-3 rounded-2xl shadow-2xl z-[150] flex items-center gap-3 animate-in slide-in-from-right">
          <CheckCircle2 size={18} />
          <p className="text-sm font-bold">Preferences updated successfully</p>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Account Settings</h1>
          <p className="text-gray-500 text-sm mt-0.5 font-medium">Manage your profile and partner matching preferences</p>
        </div>
        <button 
          onClick={() => notify('Saved')}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-100"
        >
          <Save size={16} /> Save Changes
        </button>
      </div>

      {/* Card Content */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-8">
          <div className="space-y-8">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center text-blue-600 overflow-hidden border-2 border-gray-50">
                  <img src="https://ui-avatars.com/api/?name=Student&background=EBF5FF&color=3B82F6&size=128" alt="Avatar" />
                </div>
                <button className="absolute -bottom-2 -right-2 p-1.5 bg-white rounded-lg shadow-md border border-gray-100 text-blue-600 hover:scale-110 transition-transform">
                  <Camera size={14} />
                </button>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Personal Details</h3>
                <p className="text-xs text-gray-500 mt-1 font-medium">Update your contact information below.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Full Name</label>
                <input type="text" defaultValue="Lerato Khumalo" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Email</label>
                <input type="email" defaultValue="l.khumalo@student.ac.za" className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};