import React, { useEffect, useState } from 'react';
import {
  User,
  Save,
  Mail,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../services/authService';
import type { UserRole } from '../types';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORG_ADMIN: 'Org Admin',
  COORDINATOR: 'Coordinator',
};

export const SettingsPage: React.FC = () => {
  const { profile, organization, updateProfile, changePassword } = useAuth();
  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
  }, [profile?.id, profile?.first_name, profile?.last_name]);

  const notify = (msg: string) => {
    setAlert(msg);
    window.setTimeout(() => setAlert(null), 3000);
  };

  const fullName = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim() || 'User';

  const handleSaveProfile = async () => {
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }
    setSavingProfile(true);
    const result = await updateProfile(firstName.trim(), lastName.trim());
    setSavingProfile(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    notify('Profile updated successfully');
  };

  const handleChangePassword = async () => {
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    const result = await changePassword(newPassword);
    setSavingPassword(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    notify('Password updated successfully');
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 pb-20">
      {alert && (
        <div className="fixed top-24 right-8 bg-emerald-600 text-white px-6 py-3 rounded-xl shadow-2xl z-[150] flex items-center gap-3">
          <CheckCircle2 size={18} />
          <p className="text-sm font-bold">{alert}</p>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Account Settings</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Manage your profile, organization details and password
          </p>
        </div>
        <button
          onClick={() => void handleSaveProfile()}
          disabled={savingProfile}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-60"
        >
          <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-64 space-y-1">
          <div className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold bg-blue-50 text-blue-600 border-l-4 border-blue-600">
            <User size={18} />
            Profile
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-8 space-y-8">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 overflow-hidden border-4 border-white shadow-md">
                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D6EFD&color=fff&size=128`}
                    alt="Avatar"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{fullName}</h3>
                  <p className="text-xs text-gray-500 mt-1">{profile?.email}</p>
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-2">
                    {profile ? ROLE_LABELS[profile.role] : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      size={16}
                    />
                    <input
                      type="email"
                      readOnly
                      value={profile?.email ?? ''}
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm font-bold text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Role
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={profile ? ROLE_LABELS[profile.role] : ''}
                    className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm font-bold text-gray-500 cursor-not-allowed"
                  />
                </div>
                {organization && (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Organization
                    </label>
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
                      {organization.logo_url ? (
                        <img
                          src={organization.logo_url}
                          alt={organization.name}
                          className="h-9 w-9 rounded-lg object-contain border border-gray-100 bg-white"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xs">
                          {organization.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="leading-tight">
                        <p className="text-sm font-bold text-gray-900">{organization.name}</p>
                        <p className="text-xs text-gray-400">Slug: {organization.slug}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Lock size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Change Password</h3>
                  <p className="text-xs text-gray-500">Use at least 8 characters.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  autoComplete="new-password"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <button
                onClick={() => void handleChangePassword()}
                disabled={savingPassword}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all disabled:opacity-60"
              >
                <Lock size={16} /> {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
