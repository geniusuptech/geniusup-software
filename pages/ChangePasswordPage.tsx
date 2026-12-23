import React, { useState } from 'react';
import { Lock, Eye, EyeOff, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../services/authService';

export const ChangePasswordPage: React.FC = () => {
  const { profile, changePassword, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const result = await changePassword(password);
    setSubmitting(false);
    if (result.error) setError(result.error);
  };

  return (
    <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
      <div className="relative z-10 w-full max-w-xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE6F2] overflow-hidden">
          <div className="px-8 pb-10 pt-10">
            <div className="flex flex-col items-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF3FB] text-[#1E71B8] flex items-center justify-center mb-3">
                <ShieldCheck size={28} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Change your password</h1>
              <p className="text-sm text-gray-500 mt-1 text-center">
                Hi {profile?.first_name}, set a new password before continuing.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="text-red-600 text-center font-medium text-sm">{error}</div>}

              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="New password (min. 8 characters)"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-full border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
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

              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-3 py-2.5 rounded-full border border-[#1E71B8] focus:ring-2 focus:ring-[#1E71B8]/20 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-2.5 rounded-full bg-[#1E71B8] text-white font-semibold hover:bg-[#155c95] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Updating password...' : 'Update password'}
              </button>

              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm font-semibold text-gray-500 hover:text-red-600 transition-colors"
              >
                <LogOut size={16} /> Sign out
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
