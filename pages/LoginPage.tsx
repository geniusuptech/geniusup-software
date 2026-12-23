import React, { useEffect, useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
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

const blob = (className: string, duration: number, dx: number, dy: number) => (
  <motion.div
    className={`absolute rounded-full blur-3xl ${className}`}
    animate={{ x: [0, dx, -dx * 0.4, 0], y: [0, dy, -dy * 0.6, 0], scale: [1, 1.12, 1] }}
    transition={{ duration, repeat: Infinity, ease: 'easeInOut' }}
  />
);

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
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-[#0a2f52]">
      {/* Living blue mesh background */}
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(1200px 800px at 15% 10%, #1E71B8 0%, transparent 55%), radial-gradient(1000px 700px at 85% 90%, #155c95 0%, transparent 60%), linear-gradient(160deg, #0d3f66 0%, #123f63 50%, #0a2f52 100%)',
        }}
        animate={{ backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
      />
      {blob('w-[36rem] h-[36rem] bg-[#2a86d4]/40 -top-40 -left-40', 16, 70, 50)}
      {blob('w-[32rem] h-[32rem] bg-[#4db2ff]/25 top-1/4 -right-48', 20, -60, 60)}
      {blob('w-[30rem] h-[30rem] bg-[#0e5a8a]/50 -bottom-52 left-1/4', 24, 50, -45)}
      {blob('w-72 h-72 bg-white/10 top-16 right-1/4', 12, 30, -30)}

      {/* Fine grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(4,20,35,0.55)_100%)]" />

      <motion.div
        className="relative z-10 w-[min(92vw,68rem)]"
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Card */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_40px_100px_-24px_rgba(0,0,0,0.55)] border border-white/50 overflow-hidden">
          <div className="grid md:grid-cols-[1.05fr_1fr]">
            {/* Left brand panel */}
            <div className="relative hidden md:flex flex-col justify-between bg-gradient-to-br from-[#1E71B8] via-[#2a86d4] to-[#155c95] p-10 overflow-hidden">
              <div
                className="absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)',
                  backgroundSize: '22px 22px',
                }}
              />
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
                className="relative flex items-center gap-3"
              >
                <img
                  src="/logo.png"
                  alt="GeniusUp"
                  className="h-9 w-auto object-contain bg-white rounded-xl px-3 py-1.5"
                />
              </motion.div>

              <div className="relative space-y-5">
                <motion.h2
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.6 }}
                  className="text-3xl font-black text-white leading-tight tracking-tight"
                >
                  {branding ? branding.name : 'GeniusUp'}
                  <span className="block text-lg font-semibold text-white/70 mt-1">
                    {branding ? 'Organization dashboard' : 'Student wellness platform'}
                  </span>
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.65 }}
                  className="text-sm text-white/70 leading-relaxed max-w-xs"
                >
                  Track student marks, wellness ratings and coordinator performance — all in
                  one secure workspace.
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.75 }}
                  className="flex items-center gap-2 text-xs font-semibold text-white/80"
                >
                  <ShieldCheck size={15} className="text-emerald-300" />
                  Secure multi-tenant access
                </motion.div>
              </div>

              <div className="relative">
                {branding?.logo_url && (
                  <img
                    src={branding.logo_url}
                    alt={branding.name}
                    className="h-12 w-auto object-contain rounded-xl bg-white/95 px-3 py-1.5"
                  />
                )}
              </div>
            </div>

            {/* Right form panel */}
            <div className="relative p-7 sm:p-10">
              <svg
                className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern id="card-lines" width="220" height="220" patternUnits="userSpaceOnUse">
                    <path d="M0,220 L220,0" stroke="#DCE6F2" strokeWidth="2" fill="none" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#card-lines)" />
              </svg>

              {/* Mobile branding */}
              <div className="flex md:hidden flex-col items-center pb-6 relative z-10">
                {branding?.logo_url ? (
                  <img
                    src={branding.logo_url}
                    alt={branding.name}
                    className="h-14 w-auto max-w-[180px] object-contain rounded-2xl bg-white px-4 py-2 shadow-sm border border-gray-100"
                  />
                ) : (
                  <img
                    src="/logo.png"
                    alt="GeniusUp Logo"
                    className="h-12 w-auto object-contain"
                  />
                )}
                {branding && (
                  <p className="mt-2 text-sm font-bold text-[#1E71B8]">{branding.name}</p>
                )}
              </div>

              <div className="relative z-10">
                <motion.h1
                  custom={0}
                  variants={fadeUp}
                  initial="hidden"
                  animate="show"
                  className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight"
                >
                  Welcome back
                </motion.h1>
                <motion.p
                  custom={1}
                  variants={fadeUp}
                  initial="hidden"
                  animate="show"
                  className="text-sm text-gray-500 mt-1.5 mb-8"
                >
                  Enter your credentials to continue
                </motion.p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-3 rounded-2xl"
                    >
                      {error}
                    </motion.div>
                  )}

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
                          <Loader2 size={16} className="animate-spin" /> Signing in...
                        </>
                      ) : (
                        <>
                          Sign in <ArrowRight size={16} />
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
                  © 2026 GeniusUp Platform · Secure access for administrators & coordinators
                </motion.p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
