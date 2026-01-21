import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Building2, Briefcase } from 'lucide-react';
import { Partner } from '../../types';
import { MOCK_PARTNERS } from "../../data";

interface LoginProps {
  onLogin: (partner: Partner) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('p1');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== 'Partner-123') {
        setError('Incorrect password.');
        return;
    }

    const partner = MOCK_PARTNERS.find(p => p.id === selectedPartnerId);
    if (partner) {
      onLogin(partner);
    }
  };

  return (
    <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
      <div className="relative z-40 w-[70%] min-h-[40px] mx-auto flex flex-col justify-center py-14">
        <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE6F2] overflow-hidden relative w-full">
          <svg
            className="absolute inset-0 w-full h-full opacity-40 pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="card-lines" width="220" height="220" patternUnits="userSpaceOnUse">
                <path d="M0,220 L220,0" stroke="#DCE6F2" strokeWidth="2" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#card-lines)" />
          </svg>
          
          {/* Top Nav with New Logo */}
          <div className="flex items-center justify-between px-8 pt-8 relative z-10">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-3">
                {/* YOUR IMAGE TAG APPLIED HERE */}
                <img 
                  src="/logo.png" 
                  alt="GeniusUp Logo" 
                  width={100} 
                  height={25} 
                  style={{ background: 'white', objectFit: 'contain' }} 
                />
                
                <div className="hidden sm:flex items-center gap-1 text-[#1E71B8] ml-2 border-l border-gray-300 pl-3">
                  <Building2 size={16} />
                  <span className="text-xs font-semibold uppercase tracking-wide">Partner Portal</span>
                </div>
              </div>
            </div>
            <nav className="hidden sm:flex items-center gap-6 text-xs font-bold text-gray-500">
              <a className="hover:text-[#1E71B8] transition-colors" href="#">HELP</a>
              <a className="hover:text-[#1E71B8] transition-colors" href="#">SUPPORT</a>
              <a className="text-[#1E71B8]" href="#">PARTNER LOGIN</a>
            </nav>
          </div>

          {/* Content */}
          <div className="px-8 pb-10 pt-12 relative z-10">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-[#1E71B8] rounded-full mb-4 shadow-lg shadow-blue-900/20">
                <Briefcase size={32} className="text-white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Partner Portal</h1>
              <p className="text-gray-600">Access your student assignments and invoices</p>
            </div>
            
            <form onSubmit={handleLogin} className="max-w-md mx-auto space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 text-center font-medium text-sm py-2 rounded-lg border border-red-100">{error}</div>
              )}
              
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Building2 size={18} />
                </div>
                <select
                    value={selectedPartnerId}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 rounded-lg border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none bg-white text-gray-700 appearance-none cursor-pointer font-medium"
                >
                    {MOCK_PARTNERS.map(p => (
                    <option key={p.id} value={p.id}>
                        {p.name}
                    </option>
                    ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-4 h-4 text-[#1E71B8]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>

              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="Password"
                  className="w-full pl-10 pr-10 py-3 rounded-lg border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none bg-white placeholder-gray-400 font-medium text-gray-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1E71B8] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="flex items-center justify-between px-1">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={e => setRemember(e.target.checked)}
                    className="accent-[#1E71B8] w-4 h-4 rounded border-gray-300 bg-white"
                  />
                  Remember Me
                </label>
                <a href="#" className="text-xs text-gray-600 hover:text-[#1E71B8] font-semibold transition-colors">Forgot Password?</a>
              </div>

              <button
                type="submit"
                className="w-full mt-4 py-3 rounded-lg bg-[#1E71B8] text-white font-bold hover:bg-[#155c95] transition-all transform active:scale-[0.98] shadow-lg shadow-blue-900/20"
              >
                Access Partner Dashboard
              </button>
            </form>

            <div className="text-center mt-8 p-4 bg-gray-50 rounded-lg border border-gray-100 max-w-md mx-auto">
              <p className="text-sm text-gray-700 font-semibold mb-1">
                Demo Credentials:
              </p>
              <p className="text-xs text-gray-500">
                Select Partner | Password: <span className="font-mono bg-gray-200 px-1 rounded text-gray-700">Partner-123</span>
              </p>
            </div>

            <div className="text-center text-xs font-medium text-gray-400 mt-8">© 2026 Genius UP - Partner Portal</div>
          </div>
        </div>
      </div>
    </div>
  );
};