import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GraduationCap,
  UserPlus,
  KeyRound,
  UserX,
  X,
  Loader2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Users,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { StudentDetailModal } from '../components/common/StudentDetailModal';
import { ExportMenu } from '../components/common/ExportMenu';
import { useAuth } from '../services/authService';
import { supabase } from '../services/supabase';
import {
  buildStudentPerformanceFromSubmissions,
  getGlobalCoordinators,
  groupSubmissionsByStudent,
  getGlobalStudents,
  getGlobalSubmissions,
  refreshCoordinators,
  refreshStudents,
  subscribeToCoordinators,
  subscribeToStudents,
  subscribeToSubmissions,
} from '../utils/globalState';
import { RISK_META, riskBand, riskLabel } from '../utils/analytics';
import type { Profile, StudentWithCoordinator, SubmissionWithStudent } from '../types';

interface Credentials {
  email: string;
  temp_password: string;
  login_url: string;
  title: string;
}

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

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function statusBadge(status: Profile['status']) {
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

export const CoordinatorsPage: React.FC = () => {
  const { organization } = useAuth();

  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());
  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());
  const [alert, setAlert] = useState<string | null>(null);
  const alertTimer = useRef<number | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ first_name: '', last_name: '', email: '' });
  const [addError, setAddError] = useState('');
  const [addSaving, setAddSaving] = useState(false);

  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [disableTarget, setDisableTarget] = useState<Profile | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [disableError, setDisableError] = useState('');
  const [disabling, setDisabling] = useState(false);

  const [editTarget, setEditTarget] = useState<Profile | null>(null);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDisabling, setBulkDisabling] = useState(false);
  const [expandedCoordinatorId, setExpandedCoordinatorId] = useState<string | null>(null);
  const [detailsStudent, setDetailsStudent] = useState<StudentWithCoordinator | null>(null);

  useEffect(() => subscribeToCoordinators(setCoordinators), []);
  useEffect(() => subscribeToStudents(setStudents), []);
  useEffect(() => subscribeToSubmissions(setSubmissions), []);
  useEffect(
    () => () => {
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
    },
    [],
  );

  const notify = (msg: string) => {
    setAlert(msg);
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
    alertTimer.current = window.setTimeout(() => setAlert(null), 5000);
  };

  const studentCounts = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((student) => {
      if (student.coordinator_id) {
        map.set(student.coordinator_id, (map.get(student.coordinator_id) ?? 0) + 1);
      }
    });
    return map;
  }, [students]);

  const studentsByCoordinator = useMemo(() => {
    const map = new Map<string, StudentWithCoordinator[]>();
    students.forEach((student) => {
      if (!student.coordinator_id) return;
      const list = map.get(student.coordinator_id) ?? [];
      list.push(student);
      map.set(student.coordinator_id, list);
    });
    map.forEach((list) => {
      list.sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`));
    });
    return map;
  }, [students]);

  const submissionsByStudent = useMemo(() => groupSubmissionsByStudent(submissions), [submissions]);

  const performanceByStudent = useMemo(() => {
    const map = new Map<string, ReturnType<typeof buildStudentPerformanceFromSubmissions>>();
    students.forEach((student) => {
      map.set(student.id, buildStudentPerformanceFromSubmissions(student.id, submissionsByStudent.get(student.id) ?? []));
    });
    return map;
  }, [students, submissionsByStudent]);

  const detailsPerformance = detailsStudent
    ? performanceByStudent.get(detailsStudent.id) ?? buildStudentPerformanceFromSubmissions(detailsStudent.id, submissionsByStudent.get(detailsStudent.id) ?? [])
    : null;
  const detailsSubmissions = useMemo(
    () => (detailsStudent ? submissions.filter((s) => s.student_id === detailsStudent.id) : []),
    [detailsStudent, submissions],
  );
  const detailsCoordinatorName = useMemo(() => {
    if (!detailsStudent?.coordinator_id) return '';
    const coordinator =
      detailsStudent.coordinator ?? coordinators.find((c) => c.id === detailsStudent.coordinator_id);
    return coordinator ? `${coordinator.first_name} ${coordinator.last_name}`.trim() : '';
  }, [detailsStudent, coordinators]);

  const activeCoordinators = useMemo(
    () => coordinators.filter((c) => c.status === 'ACTIVE'),
    [coordinators],
  );

  const coordinatorExportRows = useMemo(
    () => coordinators.map((coordinator) => [
      `${coordinator.first_name} ${coordinator.last_name}`.trim(),
      coordinator.email,
      students.filter((s) => s.coordinator_id === coordinator.id).length,
      coordinator.status === 'ACTIVE' ? 'Active' : coordinator.status === 'DISABLED' ? 'Disabled' : coordinator.status,
    ]),
    [coordinators, students],
  );

  const loginUrl = `${window.location.origin}/?org=${encodeURIComponent(organization?.slug ?? '')}`;

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied.`);
    } catch {
      window.prompt(`Copy ${label}:`, text);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (!addForm.first_name.trim() || !addForm.last_name.trim() || !addForm.email.trim()) {
      setAddError('First name, last name and email are required.');
      return;
    }
    setAddSaving(true);
    const { data, error } = await supabase.functions.invoke('manage-coordinators', {
      body: {
        action: 'create',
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
    setAddForm({ first_name: '', last_name: '', email: '' });
    setCredentials({
      title: 'Coordinator Created',
      email: data.credentials.email,
      temp_password: data.credentials.temp_password,
      login_url: data.credentials.login_url || loginUrl,
    });
    await refreshCoordinators();
  };

  const handleResetPassword = async (coordinator: Profile) => {
    if (
      !window.confirm(
        `Generate a new temporary password for ${coordinator.first_name} ${coordinator.last_name}?`,
      )
    ) {
      return;
    }
    setBusyId(coordinator.id);
    const { data, error } = await supabase.functions.invoke('manage-coordinators', {
      body: { action: 'reset_password', coordinator_id: coordinator.id },
    });
    setBusyId(null);
    if (error || data?.error || !data?.temp_password) {
      notify(await extractFunctionError(error, data));
      return;
    }
    setCredentials({
      title: 'Password Reset',
      email: data.email ?? coordinator.email,
      temp_password: data.temp_password,
      login_url: loginUrl,
    });
    await refreshCoordinators();
  };

  const handleDisable = async () => {
    if (!disableTarget) return;
    setDisableError('');
    setDisabling(true);
    const { data, error } = await supabase.functions.invoke('manage-coordinators', {
      body: {
        action: 'disable',
        coordinator_id: disableTarget.id,
        reassign_to_coordinator_id: reassignTo || null,
      },
    });
    setDisabling(false);
    if (error || data?.error) {
      setDisableError(await extractFunctionError(error, data));
      return;
    }
    const reassigned = data?.reassigned_students ?? 0;
    setDisableTarget(null);
    setReassignTo('');
    await refreshCoordinators();
    await refreshStudents();
    notify(
      reassigned > 0
        ? `Coordinator disabled. ${reassigned} student${reassigned === 1 ? '' : 's'} reassigned.`
        : 'Coordinator disabled.',
    );
  };

  const openEdit = (coordinator: Profile) => {
    setEditTarget(coordinator);
    setEditFirst(coordinator.first_name);
    setEditLast(coordinator.last_name);
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    if (!editFirst.trim() || !editLast.trim()) {
      setEditError('First and last name are required.');
      return;
    }
    setEditSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: editFirst.trim(), last_name: editLast.trim() })
      .eq('id', editTarget.id);
    setEditSaving(false);
    if (error) {
      setEditError(error.message);
      return;
    }
    setEditTarget(null);
    await refreshCoordinators();
    notify('Coordinator updated.');
  };

  const toggleSelectCoord = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allCoordsSelected =
    coordinators.length > 0 && coordinators.every((c) => selectedIds.has(c.id));

  const toggleSelectAllCoords = () =>
    setSelectedIds(allCoordsSelected ? new Set() : new Set(coordinators.map((c) => c.id)));

  const handleBulkDisable = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (
      !window.confirm(
        `Disable ${count} coordinator${count === 1 ? '' : 's'}? Their accounts will be deactivated. Assigned students stay assigned.`,
      )
    ) {
      return;
    }
    setBulkDisabling(true);
    let failed = 0;
    for (const id of selectedIds) {
      const { error } = await supabase.functions.invoke('manage-coordinators', {
        body: { action: 'disable', coordinator_id: id },
      });
      if (error) failed++;
    }
    setBulkDisabling(false);
    setSelectedIds(new Set());
    await refreshCoordinators();
    notify(
      failed > 0
        ? `Disabled ${count - failed}, ${failed} failed.`
        : `${count} coordinator${count === 1 ? '' : 's'} disabled.`,
    );
  };

  const handleDeleteCoord = async (coordinator: Profile) => {
    const name = `${coordinator.first_name} ${coordinator.last_name}`.trim();
    if (
      !window.confirm(
        `Permanently delete ${name}? Their account and login are removed and their students become unassigned. This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusyId(coordinator.id);
    const { error } = await supabase.functions.invoke('manage-coordinators', {
      body: { action: 'delete', coordinator_id: coordinator.id },
    });
    setBusyId(null);
    if (error) notify(`Could not delete coordinator: ${error.message}`);
    else {
      await refreshCoordinators();
      await refreshStudents();
      notify('Coordinator deleted.');
    }
  };

  const credentialMessage = credentials
    ? `${credentials.title}\nEmail: ${credentials.email}\nTemporary password: ${credentials.temp_password}\nLogin: ${credentials.login_url}`
    : '';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      {/* Add Coordinator Modal */}
      {addOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Add Coordinator
                </h3>
              </div>
              <button
                onClick={() => setAddOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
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
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={addForm.first_name}
                    onChange={(e) => setAddForm({ ...addForm, first_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={addForm.last_name}
                    onChange={(e) => setAddForm({ ...addForm, last_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                  Email
                </label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <p className="text-xs text-gray-500">
                A temporary password will be generated. The coordinator must change it on first login.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {addSaving && <Loader2 size={16} className="animate-spin" />}
                  Create Coordinator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credentials Modal */}
      {credentials && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-green-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  {credentials.title}
                </h3>
              </div>
              <button
                onClick={() => setCredentials(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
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
                  <button
                    onClick={() => void copyText(credentials.email, 'Email')}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Temporary Password
                    </p>
                    <p className="text-sm font-mono font-bold text-gray-900 break-all">
                      {credentials.temp_password}
                    </p>
                  </div>
                  <button
                    onClick={() => void copyText(credentials.temp_password, 'Password')}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Login URL</p>
                    <p className="text-xs font-semibold text-gray-700 break-all">
                      {credentials.login_url}
                    </p>
                  </div>
                  <button
                    onClick={() => void copyText(credentials.login_url, 'Login URL')}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-white transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => void copyText(credentialMessage, 'Credentials')}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Copy size={16} /> Copy all
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(credentialMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 flex items-center justify-center gap-2"
                >
                  Share on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disable Modal */}
      {disableTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-red-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Disable Coordinator
                </h3>
              </div>
              <button
                onClick={() => {
                  setDisableTarget(null);
                  setDisableError('');
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {disableError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {disableError}
                </div>
              )}
              <p className="text-sm text-gray-600">
                Disable{' '}
                <span className="font-bold text-gray-900">
                  {disableTarget.first_name} {disableTarget.last_name}
                </span>
                ? They will no longer be able to sign in.
              </p>
              {(studentCounts.get(disableTarget.id) ?? 0) > 0 && (
                <div className="space-y-2">
                  <div className="bg-amber-50 border border-amber-100 text-amber-800 text-xs font-medium px-4 py-3 rounded-xl">
                    This coordinator has {studentCounts.get(disableTarget.id)} student
                    {studentCounts.get(disableTarget.id) === 1 ? '' : 's'}. Reassign them so they
                    aren't orphaned.
                  </div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Reassign students to
                  </label>
                  <select
                    value={reassignTo}
                    onChange={(e) => setReassignTo(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="">Leave unassigned</option>
                    {activeCoordinators
                      .filter((c) => c.id !== disableTarget.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.first_name} {c.last_name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDisableTarget(null);
                    setDisableError('');
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={disabling}
                  onClick={() => void handleDisable()}
                  className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {disabling && <Loader2 size={16} className="animate-spin" />}
                  Disable Coordinator
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Coordinator Modal */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Edit Coordinator
                </h3>
              </div>
              <button
                onClick={() => setEditTarget(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {editError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {editError}
                </div>
              )}
              <div className="text-sm text-gray-500">
                {editTarget.email}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={editFirst}
                    onChange={(e) => setEditFirst(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={editLast}
                    onChange={(e) => setEditLast(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50"
                >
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

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Coordinators</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Create coordinator accounts, reset passwords, and reassign students
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportMenu
            title="Coordinators"
            subtitle="Coordinator accounts and assigned student counts"
            fileName="coordinators"
            orgName={organization?.name}
            orgLogoUrl={organization?.logo_url}
            headers={['Coordinator', 'Email', 'Students', 'Status']}
            rows={coordinatorExportRows}
            disabled={coordinators.length === 0}
          />
          <button
            onClick={() => {
              setAddOpen(true);
              setAddError('');
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            <UserPlus size={16} /> Add Coordinator
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Coordinators" value={coordinators.length} icon={GraduationCap} color="blue" hint="All coordinator accounts in this organization." />
        <StatCard label="Active" value={activeCoordinators.length} icon={CheckCircle2} color="green" hint="Coordinators who can sign in and manage students." />
        <StatCard
          label="Disabled"
          value={coordinators.filter((c) => c.status === 'DISABLED').length}
          icon={UserX}
          color="red"
          hint="Coordinator accounts currently deactivated."
        />
        <StatCard label="Students Assigned" value={students.filter((s) => s.coordinator_id).length} icon={Users} color="purple" hint="Students linked to a coordinator." />
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {coordinators.length === 0 ? (
          <div className="px-6 py-16 text-center text-gray-400 text-sm font-medium">
            No coordinators yet. Add one to start assigning students.
          </div>
        ) : (
          <>
          {selectedIds.size > 0 && (
            <div className="px-6 py-3 bg-red-50 border-b border-red-100 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-red-700">
                {selectedIds.size} coordinator{selectedIds.size === 1 ? '' : 's'} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-100"
                >
                  Clear
                </button>
                <button
                  onClick={() => void handleBulkDisable()}
                  disabled={bulkDisabling}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60"
                >
                  {bulkDisabling && <Loader2 size={14} className="animate-spin" />}
                  <UserX size={14} /> Disable Selected
                </button>
              </div>
            </div>
          )}
          <div className="overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allCoordsSelected}
                      onChange={toggleSelectAllCoords}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3">Coordinator</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Students</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coordinators.map((coordinator) => {
                  const name = `${coordinator.first_name} ${coordinator.last_name}`.trim();
                  const coordinatorStudents = studentsByCoordinator.get(coordinator.id) ?? [];
                  const expanded = expandedCoordinatorId === coordinator.id;
                  return (
                    <React.Fragment key={coordinator.id}>
                    <tr
                      className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(coordinator.id)}
                          onChange={() => toggleSelectCoord(coordinator.id)}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1E71B8&color=fff`}
                            alt={name}
                            className="h-9 w-9 rounded-lg object-cover border border-gray-100"
                          />
                          <p className="text-sm font-bold text-gray-900">{name}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{coordinator.email}</td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">
                        <button
                          onClick={() => setExpandedCoordinatorId(expanded ? null : coordinator.id)}
                          disabled={coordinatorStudents.length === 0}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100 hover:border-blue-300 hover:text-blue-700 disabled:opacity-60 transition-colors"
                          title={coordinatorStudents.length === 0 ? 'No students assigned' : expanded ? 'Hide students' : 'Show students'}
                        >
                          {studentCounts.get(coordinator.id) ?? 0}
                          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      </td>
                      <td className="px-6 py-4">{statusBadge(coordinator.status)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(coordinator)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                          <button
                            onClick={() => void handleResetPassword(coordinator)}
                            disabled={busyId === coordinator.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
                          >
                            {busyId === coordinator.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <KeyRound size={14} />
                            )}
                            Reset Password
                          </button>
                          {coordinator.status === 'ACTIVE' && (
                            <button
                              onClick={() => {
                                setDisableTarget(coordinator);
                                setReassignTo('');
                                setDisableError('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 border border-red-100 hover:bg-red-50 transition-colors"
                            >
                              <UserX size={14} />
                              Disable
                            </button>
                          )}
                          <button
                            onClick={() => void handleDeleteCoord(coordinator)}
                            disabled={busyId === coordinator.id}
                            title="Delete coordinator permanently"
                            className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                          >
                            {busyId === coordinator.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="bg-gray-50/60">
                        <td colSpan={6} className="px-6 py-4">
                          {coordinatorStudents.length === 0 ? (
                            <p className="text-sm text-gray-400">No students assigned to this coordinator.</p>
                          ) : (
                            <div className="overflow-hidden rounded-xl border border-gray-100 bg-white">
                              <table className="w-full text-xs text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
                                <thead>
                                  <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                                    <th className="px-4 py-2.5">Student</th>
                                    <th className="px-4 py-2.5">Cohort</th>
                                    <th className="px-4 py-2.5">Subs</th>
                                    <th className="px-4 py-2.5">Avg</th>
                                    <th className="px-4 py-2.5">Wellness</th>
                                    <th className="px-4 py-2.5">Risk</th>
                                    <th className="px-4 py-2.5">Last submission</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {coordinatorStudents.map((student) => {
                                    const performance = performanceByStudent.get(student.id);
                                    const risk = performance ? riskBand(performance.averageMark) : 'NO_DATA';
                                    const studentName = `${student.first_name} ${student.last_name}`.trim();
                                    return (
                                      <tr
                                        key={student.id}
                                        onClick={() => setDetailsStudent(student)}
                                        className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors"
                                      >
                                        <td className="px-4 py-3">
                                          <div className="flex items-center gap-3 min-w-0">
                                            <img
                                              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(studentName)}&background=1E71B8&color=fff`}
                                              alt={studentName}
                                              className="h-8 w-8 rounded-lg object-cover border border-gray-100 shrink-0"
                                            />
                                            <div className="min-w-0">
                                              <p className="text-xs font-bold text-gray-900 truncate">{studentName}</p>
                                              <p className="text-[11px] text-gray-500 truncate">{student.email}</p>
                                            </div>
                                          </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-gray-600">{student.cohort || '—'}</td>
                                        <td className="px-4 py-3 text-xs font-bold text-gray-900">{performance?.totalSubmissions ?? 0}</td>
                                        <td className="px-4 py-3">
                                          <span className="text-xs font-black text-gray-900">
                                            {performance?.averageMark !== null && performance?.averageMark !== undefined ? `${performance.averageMark.toFixed(1)}%` : '—'}
                                          </span>
                                          {performance?.averageMark !== null && performance?.averageMark !== undefined && (
                                            <span className="block text-[10px] font-bold text-gray-400 uppercase">{riskLabel(performance.averageMark)}</span>
                                          )}
                                        </td>
                                        <td className="px-4 py-3 text-xs font-bold text-gray-700">
                                          {performance?.latestWellnessRating !== null && performance?.latestWellnessRating !== undefined ? `${performance.latestWellnessRating}/5` : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                          <span className={`inline-flex px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${RISK_META[risk].badge}`}>
                                            {RISK_META[risk].label}
                                          </span>
                                        </td>
                                        <td className="px-4 py-3 text-xs font-semibold text-gray-500">{formatDate(performance?.lastMarkDate)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {detailsStudent && detailsPerformance && (
        <StudentDetailModal
          student={detailsStudent}
          performance={detailsPerformance}
          submissions={detailsSubmissions}
          coordinatorName={detailsCoordinatorName}
          orgName={organization?.name}
          orgLogoUrl={organization?.logo_url}
          onClose={() => setDetailsStudent(null)}
        />
      )}
    </div>
  );
};
