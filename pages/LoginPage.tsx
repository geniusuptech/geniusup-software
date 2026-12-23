import React, { useEffect, useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { resolveLoginBranding, useAuth, type OrgBranding } from '../services/authService';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.15 + i * 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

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
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-6 bg-[#155c95]">
      {/* Animated gradient backdrop */}
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, #1E71B8 0%, #2a86d4 45%, #155c95 100%)',
        }}
        animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      />
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Floating orbs */}
      <motion.div
        className="absolute -top-32 -left-32 w-96 h-96 bg-white/15 rounded-full blur-3xl"
        animate={{ x: [0, 60, -20, 0], y: [0, -40, 30, 0], scale: [1, 1.15, 0.95, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-40 -right-24 w-[28rem] h-[28rem] bg-[#0d3f66]/60 rounded-full blur-3xl"
        animate={{ x: [0, -70, 20, 0], y: [0, 50, -30, 0], scale: [1, 0.9, 1.1, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"
        animate={{ y: [0, -30, 0], x: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="relative z-10 w-full max-w-md"
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Card */}
        <div className="bg-white rounded-[2.5rem] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] border border-white/60 overflow-hidden">
          {/* Decorative lines inside card */}
          <svg
            className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="card-lines" width="220" height="220" patternUnits="userSpaceOnUse">
                <path d="M0,220 L220,0" stroke="#DCE6F2" strokeWidth="2" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#card-lines)" />
          </svg>

          {/* Branding header */}
          <div className="flex flex-col items-center pt-10 pb-6 relative z-10">
            {branding ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3, duration: 0.5, ease: 'backOut' }}
                className="flex flex-col items-center"
              >
                {branding.logo_url ? (
                  <motion.img
                    src={branding.logo_url}
                    alt={branding.name}
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-16 w-auto max-w-[200px] object-contain rounded-2xl bg-white px-4 py-2 shadow-md border border-gray-100"
                  />
                ) : (
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-16 w-16 rounded-3xl bg-[#EAF3FB] text-[#1E71B8] flex items-center justify-center font-black text-2xl shadow-md border border-[#DCE6F2]"
                  >
                    {branding.name.slice(0, 2).toUpperCase()}
                  </motion.div>
                )}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45 }}
                  className="mt-3 text-sm font-bold text-[#1E71B8] tracking-wide"
                >
                  {branding.name}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.55 }}
                  className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mt-0.5"
                >
                  Powered by GeniusUp
                </motion.p>
              </motion.div>
            ) : (
              <motion.img
                src="/logo.png"
                alt="GeniusUp Logo"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="h-14 w-auto object-contain drop-shadow-sm"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            )}
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6, type: 'spring', stiffness: 260, damping: 18 }}
              className="hidden mt-4 bg-gray-900 text-white font-black text-2xl px-4 py-2 rounded-full tracking-tighter"
            >
              GENIUS<span className="font-light">UP</span>
            </motion.div>
          </div>

          {/* Content */}
          <div className="px-10 pb-10 relative z-10">
            <motion.h1
              custom={0}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="text-2xl font-black text-center text-gray-900 tracking-tight"
            >
              Welcome back
            </motion.h1>
            <motion.p
              custom={1}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="text-center text-sm text-gray-500 mt-1.5 mb-8"
            >
              Sign in to your dashboard
            </motion.p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-3 rounded-2xl text-center"
                >
                  {error}
                </motion.div>
              )}

              {/* Email */}
              <motion.div custom={2} variants={fadeUp} initial="hidden" animate="show" className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Email address"
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#DCE6F2] bg-gray-50/60 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#1E71B8] focus:ring-4 focus:ring-[#1E71B8]/10 outline-none transition-all"
                />
              </motion.div>

              {/* Password */}
              <motion.div custom={3} variants={fadeUp} initial="hidden" animate="show" className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1E71B8]">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3.5 rounded-2xl border border-[#DCE6F2] bg-gray-50/60 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#1E71B8] focus:ring-4 focus:ring-[#1E71B8]/10 outline-none transition-all"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1E71B8] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </motion.button>
              </motion.div>

              {/* Options */}
              <motion.div
                custom={4}
                variants={fadeUp}
                initial="hidden"
                animate="show"
                className="flex items-center justify-between px-1"
              >
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-[#1E71B8] w-4 h-4 rounded"
                  />
                  Remember me
                </label>
                <a href="#" className="text-xs text-[#1E71B8] hover:underline font-semibold">
                  Reset password?
                </a>
              </motion.div>

              {/* Submit */}
              <motion.div custom={5} variants={fadeUp} initial="hidden" animate="show">
                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={submitting ? undefined : { scale: 1.015, y: -1 }}
                  whileTap={submitting ? undefined : { scale: 0.98 }}
                  className="w-full mt-2 py-3.5 rounded-2xl bg-[#1E71B8] text-white font-bold text-sm tracking-wide hover:bg-[#155c95] transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-[#1E71B8]/25 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Logging in...
                    </>
                  ) : (
                    <>
                      Log in <ArrowRight size={16} />
                    </>
                  )}
                </motion.button>
              </motion.div>
            </form>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="text-center text-[11px] text-gray-400 mt-8"
            >
              © 2026 GeniusUp Platform. All rights reserved.
            </motion.p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
