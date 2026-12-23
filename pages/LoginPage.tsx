import React, { useEffect, useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { resolveLoginBranding, useAuth, type OrgBranding } from '../services/authService';

export const LoginPage: React.FC = () => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [branding, setBranding] = useState<OrgBranding | null>(null);

  useEffect(() => {
    let cancelled = false;
    resolveLoginBranding()
      .then((org) => {
        if (!cancelled) setBranding(org);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (result.error) setError(result.error);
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
              <div className="text-[#1E71B8] font-extrabold text-xl tracking-tight flex items-center gap-1">
                <img
                  src="/logo.png"
                  alt="GeniusUp Logo"
                  width={100}
                  height={25}
                  style={{ background: 'white', objectFit: 'contain' }}
                />
              </div>
            </div>
            <nav className="flex items-center gap-8 text-sm font-semibold text-gray-700">
              <a className="hover:text-[#1E71B8]" href="#">ABOUT US</a>
              <a className="hover:text-[#1E71B8]" href="#">CONTACT</a>
              <a className="text-[#1E71B8]" href="#">LOG IN</a>
            </nav>
          </div>

          {/* Content */}
          <div className="px-8 pb-10 pt-12 relative z-10">
            {branding && (
              <div className="flex flex-col items-center gap-2 mb-6">
                {branding.logo_url ? (
                  <img
                    src={branding.logo_url}
                    alt={branding.name}
                    className="h-14 w-auto max-w-[180px] object-contain"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-2xl bg-[#EAF3FB] text-[#1E71B8] flex items-center justify-center font-black text-lg">
                    {branding.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <p className="text-sm font-bold text-[#1E71B8]">{branding.name}</p>
              </div>
            )}
            <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">Log in</h1>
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
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Email"
                  autoComplete="email"
                  className="w-full pl-10 pr-3 py-2 rounded-full border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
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
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2 rounded-full border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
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
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-[#1E71B8]"
                  />
                  Remember Me
                </label>
                <a href="#" className="text-xs text-gray-600 hover:text-[#1E71B8] font-medium">
                  Reset Password?
                </a>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-2 rounded-full bg-[#1E71B8] text-white font-semibold hover:bg-[#155c95] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? 'Logging in...' : 'Log in'}
              </button>
            </form>

            {/* Footer */}
            <div className="text-center text-sm text-gray-600 mt-10">© 2026 Genius UP</div>
          </div>
        </div>
      </div>
    </div>
  );
};
