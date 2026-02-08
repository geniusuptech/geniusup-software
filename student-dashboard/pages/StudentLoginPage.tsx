import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, GraduationCap } from 'lucide-react';

export const StudentLoginPage: React.FC<{ onLogin?: (email: string) => void }> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string) => {
    // Simple email regex for validation
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password !== 'Student-123') {
      setError('Incorrect password.');
      return;
    }
    onLogin?.(email);
  };

  return (
    <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
      <div className="relative z-10 w-full min-h-[60px] mx-auto flex flex-col justify-center px-10 py-14">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE6F2] overflow-hidden relative">
          {/* Decorative lines inside card */}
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
          
          {/* Top Nav */}
          <div className="flex items-center justify-between px-8 pt-8 relative z-10">
            <div className="flex items-center gap-2">
              <div className="text-[#1E71B8] font-extrabold text-xl tracking-tight flex items-center gap-2">
                <img src="/logo.png" alt="GeniusUp Logo" width={100} height={25} style={{ background: 'white', objectFit: 'contain' }} />
                <div className="flex items-center gap-1 text-[#1E71B8]">
                  <GraduationCap size={20} />
                  <span className="text-sm font-semibold">Student Portal</span>
                </div>
              </div>
            </div>
            <nav className="flex items-center gap-8 text-sm font-semibold text-gray-700">
              <a className="hover:text-[#1E71B8]" href="#">HELP</a>
              <a className="hover:text-[#1E71B8]" href="#">SUPPORT</a>
              <a className="text-[#1E71B8]" href="#">STUDENT LOGIN</a>
            </nav>
          </div>

          {/* Content */}
          <div className="px-8 pb-10 pt-12 relative z-10">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-[#1E71B8] rounded-full mb-4">
                <GraduationCap size={32} className="text-white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Student Portal</h1>
              <p className="text-gray-600">Access your courses, assignments, and grades</p>
            </div>
            
            <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-4">
              {error && (
                <div className="text-red-600 text-center font-medium mb-2">{error}</div>
              )}
              {/* Email */}
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="Student Email"
                  className="w-full pl-10 pr-3 py-3 rounded-lg border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
                />
              </div>

              {/* Password */}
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
                  className="w-full pl-10 pr-10 py-3 rounded-lg border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Options */}
              <div className="flex items-center justify-between px-1">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={e => setRemember(e.target.checked)}
                    className="accent-[#1E71B8]"
                  />
                  Remember Me
                </label>
                <a href="#" className="text-xs text-gray-600 hover:text-[#1E71B8] font-medium">Forgot Password?</a>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="w-full mt-4 py-3 rounded-lg bg-[#1E71B8] text-white font-semibold hover:bg-[#155c95] transition-colors shadow-lg"
              >
                Access Student Portal
              </button>
            </form>

            {/* Help Text */}
            <div className="text-center mt-8 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">
                <strong>Demo Credentials:</strong>
              </p>
              <p className="text-xs text-gray-500">
                Email: any valid email | Password: Student-123
              </p>
            </div>

            {/* Footer */}
            <div className="text-center text-sm text-gray-600 mt-8">© 2026 Genius UP - Student Portal</div>
          </div>
        </div>
      </div>
    </div>
  );
};