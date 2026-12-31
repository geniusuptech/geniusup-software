import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import type { MembershipStatus, Profile, UserRole } from '../../types';

export type ManagedAdminRole = Extract<UserRole, 'ORG_ADMIN' | 'SUPER_ADMIN'>;

interface AdminAccountsManagerProps {
  targetRole: ManagedAdminRole;
  organizationId?: string | null;
  organizationName?: string;
  onChanged?: () => void;
}

interface Credentials {
  email: string;
  temp_password: string;
  login_url: string;
}

const EMPTY_FORM = { first_name: '', last_name: '', email: '' };

async function extractFunctionError(error: unknown, data: unknown): Promise<string> {
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
    return String((data as { error: string }).error);
  }
  if (error) {
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const parsed = await ctx.json();
        if (parsed?.error) return String(parsed.error);
      }
    } catch {
      // ignore
    }
    return error instanceof Error ? error.message : 'Request failed';
  }
  return 'Request failed';
}

function statusBadge(status: MembershipStatus) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-[10px] font-black uppercase tracking-wide">
        <CheckCircle2 size={12} /> Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 text-[10px] font-black uppercase tracking-wide">
      <AlertTriangle size={12} /> {status === 'DISABLED' ? 'Disabled' : status}
    </span>
  );
}

export const AdminAccountsManager: React.FC<AdminAccountsManagerProps> = ({
  targetRole,
  organizationId = null,
  organizationName,
  onChanged,
}) => {
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<string | null>(null);
  const alertTimer = useRef<number | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [addError, setAddError] = useState('');
  const [addSaving, setAddSaving] = useState(false);

  const [editTarget, setEditTarget] = useState<Profile | null>(null);
  const [editForm, setEditForm] = useState({ ...EMPTY_FORM, status: 'ACTIVE' as MembershipStatus });
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const roleLabel = targetRole === 'SUPER_ADMIN' ? 'Super Admin' : 'Organization Admin';

  const notify = useCallback((msg: string) => {
    setAlert(msg);
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
    alertTimer.current = window.setTimeout(() => setAlert(null), 5000);
  }, []);

  useEffect(
    () => () => {
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
    },
    [],
  );

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('profiles')
      .select('*')
      .eq('role', targetRole)
      .order('first_name', { ascending: true });
    if (targetRole === 'ORG_ADMIN') query = query.eq('organization_id', organizationId);
    const { data, error } = await query;
    setLoading(false);
    if (error) {
      notify(`Could not load ${roleLabel.toLowerCase()}s: ${error.message}`);
      return;
    }
    setAdmins((data ?? []) as Profile[]);
  }, [notify, organizationId, roleLabel, targetRole]);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied.`);
    } catch {
      window.prompt(`Copy ${label}:`, text);
    }
  };

  const credentialMessage = credentials
    ? `Email: ${credentials.email}\nTemporary password: ${credentials.temp_password}\nLogin: ${credentials.login_url}`
    : '';

  const openAdd = () => {
    setAddForm(EMPTY_FORM);
    setAddError('');
    setAddOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (!addForm.first_name.trim() || !addForm.last_name.trim() || !addForm.email.trim()) {
      setAddError('First name, last name and email are required.');
      return;
    }

    setAddSaving(true);
    const { data, error } = await supabase.functions.invoke('manage-admin-users', {
      body: {
        action: 'create',
        target_role: targetRole,
        organization_id: targetRole === 'ORG_ADMIN' ? organizationId : undefined,
        first_name: addForm.first_name,
        last_name: addForm.last_name,
        email: addForm.email,
        origin: window.location.origin,
      },
    });
    setAddSaving(false);

    if (error || data?.error || !data?.credentials) {
      setAddError(await extractFunctionError(error, data));
      return;
    }

    setAddOpen(false);
    setCredentials(data.credentials);
    await loadAdmins();
    onChanged?.();
    notify(
      data.email_sent === false
        ? `${roleLabel} created, but the credentials email could not be sent.`
        : `${roleLabel} created${data.email_sent ? ' and emailed' : ''}.`,
    );
  };

  const openEdit = (admin: Profile) => {
    setEditTarget(admin);
    setEditForm({
      first_name: admin.first_name,
      last_name: admin.last_name,
      email: admin.email,
      status: admin.status,
    });
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    if (!editForm.first_name.trim() || !editForm.last_name.trim() || !editForm.email.trim()) {
      setEditError('First name, last name and email are required.');
      return;
    }

    setEditSaving(true);
    const { data, error } = await supabase.functions.invoke('manage-admin-users', {
      body: {
        action: 'update',
        profile_id: editTarget.id,
        first_name: editForm.first_name,
        last_name: editForm.last_name,
        email: editForm.email,
        status: editForm.status,
      },
    });
    setEditSaving(false);

    if (error || data?.error) {
      setEditError(await extractFunctionError(error, data));
      return;
    }

    setEditTarget(null);
    await loadAdmins();
    onChanged?.();
    notify(`${roleLabel} updated.`);
  };

  const handleResetPassword = async (admin: Profile) => {
    const name = `${admin.first_name} ${admin.last_name}`.trim();
    if (!window.confirm(`Generate a new temporary password for ${name}?`)) return;
    setBusyId(admin.id);
    const { data, error } = await supabase.functions.invoke('manage-admin-users', {
      body: { action: 'reset_password', profile_id: admin.id },
    });
    setBusyId(null);
    if (error || data?.error || !data?.temp_password) {
      notify(await extractFunctionError(error, data));
      return;
    }
    setCredentials({
      email: data.email ?? admin.email,
      temp_password: data.temp_password,
      login_url: data.login_url ?? window.location.origin,
    });
    notify(
      data.email_sent === false
        ? 'Password reset, but the email could not be sent.'
        : data.email_sent
          ? 'Password reset and emailed.'
          : 'Password reset.',
    );
  };

  const activeCount = useMemo(() => admins.filter((a) => a.status === 'ACTIVE').length, [admins]);

  return (
    <div className="space-y-4">
      {alert && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-medium px-4 py-3 rounded-xl">
          {alert}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">
            {organizationName ? `${organizationName} Admins` : `${roleLabel}s`}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {admins.length} account{admins.length === 1 ? '' : 's'} · {activeCount} active
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors"
        >
          <UserPlus size={16} /> Add {roleLabel}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="px-6 py-12 flex items-center justify-center text-gray-400 text-sm font-medium">
            <Loader2 size={20} className="animate-spin mr-2" /> Loading admin accounts...
          </div>
        ) : admins.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400 text-sm font-medium">
            No {roleLabel.toLowerCase()} accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xs">
                          {`${admin.first_name?.[0] ?? ''}${admin.last_name?.[0] ?? ''}`.toUpperCase() || 'AD'}
                        </div>
                        <p className="text-sm font-bold text-gray-900">
                          {admin.first_name} {admin.last_name}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{admin.email}</td>
                    <td className="px-6 py-4">{statusBadge(admin.status)}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(admin.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(admin)}
                          disabled={busyId === admin.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {busyId === admin.id ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(admin)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[220] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Add {roleLabel}
                </h3>
              </div>
              <button onClick={() => setAddOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {addError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {addError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">First Name</label>
                  <input
                    type="text"
                    value={addForm.first_name}
                    onChange={(e) => setAddForm({ ...addForm, first_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Last Name</label>
                  <input
                    type="text"
                    value={addForm.last_name}
                    onChange={(e) => setAddForm({ ...addForm, last_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Email</label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <p className="text-xs text-gray-500">
                A temporary password will be generated. The account must change it on first login.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {addSaving && <Loader2 size={16} className="animate-spin" />}
                  Create {roleLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[220] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Edit {roleLabel}
                </h3>
              </div>
              <button onClick={() => setEditTarget(null)} className="p-2 hover:bg-gray-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {editError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {editError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">First Name</label>
                  <input
                    type="text"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Last Name</label>
                  <input
                    type="text"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as MembershipStatus })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INVITED">Invited</option>
                  <option value="DISABLED">Disabled</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditTarget(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => void handleEditSave()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {editSaving && <Loader2 size={16} className="animate-spin" />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {credentials && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[230] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-green-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  {roleLabel} Credentials
                </h3>
              </div>
              <button onClick={() => setCredentials(null)} className="p-2 hover:bg-gray-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-100 text-blue-800 text-xs font-medium px-4 py-3 rounded-xl">
                Share these credentials securely. The temporary password must be changed on first login.
              </div>
              <div className="space-y-3">
                <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email</p>
                    <p className="text-sm font-bold text-gray-900 truncate">{credentials.email}</p>
                  </div>
                  <button onClick={() => void copyText(credentials.email, 'Email')} className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white">
                    <Copy size={16} />
                  </button>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Temporary Password</p>
                    <p className="text-sm font-mono font-bold text-gray-900 break-all">{credentials.temp_password}</p>
                  </div>
                  <button onClick={() => void copyText(credentials.temp_password, 'Password')} className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white">
                    <Copy size={16} />
                  </button>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Login URL</p>
                    <p className="text-xs font-semibold text-gray-700 break-all">{credentials.login_url}</p>
                  </div>
                  <button onClick={() => void copyText(credentials.login_url, 'Login URL')} className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white">
                    <Copy size={16} />
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => void copyText(credentialMessage, 'Credentials')} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 flex items-center justify-center gap-2">
                  <Copy size={16} /> Copy all
                </button>
                <a href={`https://wa.me/?text=${encodeURIComponent(credentialMessage)}`} target="_blank" rel="noopener noreferrer" className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 flex items-center justify-center gap-2">
                  Share on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
