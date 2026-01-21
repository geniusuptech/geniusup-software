import React, { useState } from 'react';
import { 
  User, Bell, FileText, Sparkles, Save, 
  UploadCloud, Camera, Lock, Eye, EyeOff, 
  CheckCircle2, GraduationCap, ShieldCheck, HeartPulse
} from 'lucide-react';
import { motion } from 'framer-motion';

export const StudentSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('My Profile');
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3000);
  };

  const tabs = [
    { id: 'My Profile', icon: User },
    { id: 'Academic Records', icon: FileText }, // Focused on transcripts/grades
    { id: 'Support Matching', icon: HeartPulse }, // Focused on Partner linking
    { id: 'Security', icon: Lock },
  ];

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

      <div className="flex flex-col md:flex-row gap-8">
        {/* Navigation */}
        <div className="w-full md:w-64 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab.id 
                ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' 
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              <tab.icon size={18} />
              {tab.id}
            </button>
          ))}
        </div>

        {/* Card Content */}
        <div className="flex-1 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-8">
            
            {activeTab === 'My Profile' && (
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
            )}

            {activeTab === 'Academic Records' && (
              <div className="space-y-6">
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center gap-4">
                  <div className="p-2 bg-emerald-500 text-white rounded-lg"><ShieldCheck size={20} /></div>
                  <div>
                    <h4 className="text-sm font-black text-emerald-900">University Verified</h4>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase">Transcript data synced via API</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black text-gray-900 px-1">Last Uploaded Documents</h3>
                  <div className="border border-gray-100 rounded-2xl divide-y divide-gray-50">
                    <div className="p-4 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <FileText className="text-gray-400" size={18} />
                        <div>
                          <p className="text-xs font-bold text-gray-900">2025_Final_Transcript.pdf</p>
                          <p className="text-[10px] text-gray-400">Verified on Jan 12, 2026</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2 py-1 rounded-full uppercase">Current</span>
                    </div>
                  </div>
                  <button className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center gap-2 hover:border-blue-400 hover:bg-blue-50/30 transition-all group">
                    <UploadCloud className="text-gray-400 group-hover:text-blue-500" />
                    <span className="text-xs font-bold text-gray-500 group-hover:text-blue-600">Upload new transcript or grade report</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'Support Matching' && (
              <div className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                  <p className="text-xs font-bold text-blue-800">
                    Based on your synced grades, we match you with partners who can assist with your specific subjects or wellness.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">Academic Tutoring</h4>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Enable matching for low-performing subjects</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">Wellness Support</h4>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Connect with wellness partners if risk is high</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Security' && (
              <div className="space-y-6">
                 <div className="relative max-w-sm">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 mb-2 block">Change Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="New Password"
                        className="w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-100 outline-none" 
                      />
                      <button 
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </motion.div>
  );
};