import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  GraduationCap,
  Upload,
  Plus,
  Search,
  Copy,
  Send,
  Trash2,
  X,
  Loader2,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  Pencil,
  Eye,
  MoreVertical,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { StudentDetailModal } from '../components/common/StudentDetailModal';
import { ExportMenu } from '../components/common/ExportMenu';
import { useAuth } from '../services/authService';
import {
  buildStudentPerformanceFromSubmissions,
  bulkCreateStudents,
  groupSubmissionsByStudent,
  createStudent,
  deleteStudent,
  getGlobalCoordinators,
  getGlobalStudents,
  getGlobalSubmissions,
  recordImportBatch,
  selectStudentsForCoordinatorOrAdmin,
  sendLinkReminders,
  submissionLink,
  updateStudent,
  subscribeToCoordinators,
  subscribeToStudents,
  subscribeToSubmissions,
} from '../utils/globalState';
import { downloadCsvTemplate, parseCsvFile } from '../utils/csv';
import { RISK_META, riskBand, riskLabel } from '../utils/analytics';
import { hasPendingReminderSubmission, pendingReminderCount } from '../utils/studentUtils';
import type {
  Profile,
  StudentRecord,
  StudentWithCoordinator,
  SubmissionWithStudent,
} from '../types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface PreviewRow {
  row: number;
  first_name: string;
  last_name: string;
  email: string;
  cohort: string | null;
  coordinator_first_name: string;
  coordinator_last_name: string;
  coordinator_id: string | null;
  coordinator_label: string;
  errors: string[];
}

function fullName(student: Pick<StudentRecord, 'first_name' | 'last_name'>): string {
  return `${student.first_name} ${student.last_name}`.trim();
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const StudentsPage: React.FC = () => {
  const { profile, organization } = useAuth();
  const isOrgAdmin = profile?.role === 'ORG_ADMIN';

  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());
  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());

  const [searchQuery, setSearchQuery] = useState('');
  const [cohortFilter, setCohortFilter] = useState('All Cohorts');
  const [coordinatorFilter, setCoordinatorFilter] = useState('All Coordinators');
  const [alert, setAlert] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [actionsMenuId, setActionsMenuId] = useState<string | null>(null);
  const alertTimer = useRef<number | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    cohort: '',
    coordinator_id: '',
  });
  const [addError, setAddError] = useState('');
  const [addSaving, setAddSaving] = useState(false);
  const [editTarget, setEditTarget] = useState<StudentWithCoordinator | null>(null);
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    cohort: '',
    coordinator_id: '',
  });
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkEmailing, setBulkEmailing] = useState(false);
  const [page, setPage] = useState(1);
  const [detailsStudent, setDetailsStudent] = useState<StudentWithCoordinator | null>(null);
  const [detailsCoordinatorId, setDetailsCoordinatorId] = useState('');
  const [reassigning, setReassigning] = useState(false);
  const PAGE_SIZE = 12;

  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [sendImportEmails, setSendImportEmails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => subscribeToStudents(setStudents), []);
  useEffect(() => subscribeToSubmissions(setSubmissions), []);
  useEffect(() => subscribeToCoordinators(setCoordinators), []);
  useEffect(() => setPage(1), [searchQuery, cohortFilter, coordinatorFilter]);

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

  const latestByStudent = useMemo(() => {
    const map = new Map<string, SubmissionWithStudent>();
    submissions.forEach((submission) => {
      if (!map.has(submission.student_id)) map.set(submission.student_id, submission);
    });
    return map;
  }, [submissions]);

  const submissionsByStudent = useMemo(() => groupSubmissionsByStudent(submissions), [submissions]);

  const displayedStudents = useMemo(() => {
    const base = selectStudentsForCoordinatorOrAdmin(students, coordinators, profile!);
    const q = searchQuery.trim().toLowerCase();
    const filtered = base.filter((student) => {
      const matchesSearch =
        !q ||
        fullName(student).toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        (student.cohort ?? '').toLowerCase().includes(q);
      const matchesCohort = cohortFilter === 'All Cohorts' || student.cohort === cohortFilter;
      const matchesCoordinator =
        coordinatorFilter === 'All Coordinators' ||
        student.coordinator_id === coordinatorFilter;
      return matchesSearch && matchesCohort && matchesCoordinator;
    });
    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [students, coordinators, profile, searchQuery, cohortFilter, coordinatorFilter]);

  const totalPages = Math.max(1, Math.ceil(displayedStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(
    () => displayedStudents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [displayedStudents, safePage],
  );
  const paginatedPerformance = useMemo(() => {
    const map = new Map<string, ReturnType<typeof buildStudentPerformanceFromSubmissions>>();
    paginatedStudents.forEach((student) => {
      map.set(student.id, buildStudentPerformanceFromSubmissions(student.id, submissionsByStudent.get(student.id) ?? []));
    });
    return map;
  }, [paginatedStudents, submissionsByStudent]);

  const studentExportRows = () => {
    return displayedStudents.map((student) => {
      const latest = latestByStudent.get(student.id);
      const performance = buildStudentPerformanceFromSubmissions(student.id, submissionsByStudent.get(student.id) ?? []);
      const coordinator = student.coordinator
        ? `${student.coordinator.first_name} ${student.coordinator.last_name}`.trim()
        : 'Unassigned';
      const reminderCount = pendingReminderCount(student);
      const reminderPending = hasPendingReminderSubmission(student, latest?.submitted_at);
      const status = reminderPending
        ? reminderCount > 1
          ? 'Missing'
          : 'Reminder sent'
        : latest
          ? 'Submitted'
          : 'Pending';
      const risk = performance.averageMark !== null ? riskBand(performance.averageMark) : 'NO_DATA';
      return [
        fullName(student),
        student.email,
        coordinator,
        student.cohort ?? '',
        performance.totalSubmissions,
        performance.averageMark !== null ? `${performance.averageMark.toFixed(1)}%` : '—',
        performance.latestWellnessRating !== null ? `${performance.latestWellnessRating}/5` : '—',
        RISK_META[risk].label,
        formatDate(performance.lastMarkDate ?? latest?.submitted_at),
        status,
      ];
    });
  };

  const cohorts = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.cohort) set.add(s.cohort);
    });
    return Array.from(set).sort();
  }, [students]);

  const activeCoordinators = useMemo(
    () => coordinators.filter((c) => c.status === 'ACTIVE'),
    [coordinators],
  );

  const submittedCount = displayedStudents.filter((s) => latestByStudent.has(s.id)).length;
  const pendingCount = displayedStudents.length - submittedCount;

  const detailsPerformance = detailsStudent
    ? buildStudentPerformanceFromSubmissions(detailsStudent.id, submissionsByStudent.get(detailsStudent.id) ?? [])
    : null;
  const detailsSubmissions = useMemo(
    () => (detailsStudent ? submissions.filter((s) => s.student_id === detailsStudent.id) : []),
    [detailsStudent, submissions],
  );
  const detailsCoordinatorName = useMemo(() => {
    if (!detailsStudent?.coordinator_id) return '';
    const coordinator =
      detailsStudent.coordinator ??
      coordinators.find((c) => c.id === detailsStudent.coordinator_id);
    return coordinator ? `${coordinator.first_name} ${coordinator.last_name}`.trim() : '';
  }, [detailsStudent, coordinators]);

  const openDetails = (student: StudentWithCoordinator) => {
    setDetailsStudent(student);
    setDetailsCoordinatorId(student.coordinator_id ?? '');
  };

  const handleReassign = async () => {
    if (!detailsStudent) return;
    setReassigning(true);
    const result = await updateStudent(detailsStudent.id, {
      coordinator_id: detailsCoordinatorId || null,
    });
    setReassigning(false);
    if (result.error) notify(`Could not reassign student: ${result.error}`);
    else {
      notify('Student reassigned.');
      setDetailsStudent(null);
    }
  };

  const handleCopyLink = async (student: StudentWithCoordinator) => {
    const link = submissionLink(student.submission_token);
    try {
      await navigator.clipboard.writeText(link);
      notify(`Submission link copied for ${fullName(student)}.`);
    } catch {
      window.prompt('Copy this submission link:', link);
    }
  };

  const handleResend = async (student: StudentWithCoordinator) => {
    setResendingId(student.id);
    const result = await sendLinkReminders([student.id]);
    setResendingId(null);
    if (result.sent > 0) {
      notify(`Submission link emailed to ${student.email}.`);
    } else if (result.error) {
      notify(`Email not sent: ${result.error}`);
    } else {
      notify('No email was sent.');
    }
  };

  const handleDelete = async (student: StudentWithCoordinator) => {
    if (
      !window.confirm(
        `Delete ${fullName(student)}? Their submissions will also be removed. This cannot be undone.`,
      )
    ) {
      return;
    }
    const result = await deleteStudent(student.id);
    if (result.error) notify(`Could not delete student: ${result.error}`);
    else notify('Student deleted.');
  };

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelected =
    displayedStudents.length > 0 && displayedStudents.every((s) => selectedIds.has(s.id));

  const toggleSelectAll = () =>
    setSelectedIds(allSelected ? new Set() : new Set(displayedStudents.map((s) => s.id)));

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (
      !window.confirm(
        `Delete ${count} student${count === 1 ? '' : 's'}? Their submissions will also be removed. This cannot be undone.`,
      )
    ) {
      return;
    }
    setBulkDeleting(true);
    let failed = 0;
    for (const id of selectedIds) {
      const r = await deleteStudent(id);
      if (r.error) failed++;
    }
    setBulkDeleting(false);
    setSelectedIds(new Set());
    notify(
      failed > 0
        ? `Deleted ${count - failed} student${count - failed === 1 ? '' : 's'}, ${failed} failed.`
        : `${count} student${count === 1 ? '' : 's'} deleted.`,
    );
  };

  const handleBulkEmail = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkEmailing(true);
    const result = await sendLinkReminders(ids);
    setBulkEmailing(false);
    if (result.error && result.sent === 0) {
      notify(`Could not send link emails: ${result.error}`);
      return;
    }
    notify(
      `Link emails sent: ${result.sent}${result.failed ? `, failed: ${result.failed}` : ''}.`,
    );
    setSelectedIds(new Set());
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (!addForm.first_name.trim() || !addForm.last_name.trim() || !addForm.email.trim()) {
      setAddError('First name, last name and email are required.');
      return;
    }
    if (!EMAIL_RE.test(addForm.email.trim())) {
      setAddError('Please enter a valid email address.');
      return;
    }
    setAddSaving(true);
    const result = await createStudent({
      first_name: addForm.first_name,
      last_name: addForm.last_name,
      email: addForm.email,
      cohort: addForm.cohort,
      coordinator_id: addForm.coordinator_id || null,
    });
    setAddSaving(false);
    if (result.error) {
      setAddError(result.error);
      return;
    }
    setAddOpen(false);
    setAddForm({ first_name: '', last_name: '', email: '', cohort: '', coordinator_id: '' });
    notify('Student added.');
  };

  const openEdit = (student: StudentWithCoordinator) => {
    setEditTarget(student);
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      cohort: student.cohort ?? '',
      coordinator_id: student.coordinator_id ?? '',
    });
    setEditError('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');
    if (!editForm.first_name.trim() || !editForm.last_name.trim() || !editForm.email.trim()) {
      setEditError('First name, last name and email are required.');
      return;
    }
    if (!EMAIL_RE.test(editForm.email.trim())) {
      setEditError('Please enter a valid email address.');
      return;
    }
    setEditSaving(true);
    const result = await updateStudent(editTarget.id, {
      first_name: editForm.first_name,
      last_name: editForm.last_name,
      email: editForm.email.trim().toLowerCase(),
      cohort: editForm.cohort.trim() || null,
      ...(isOrgAdmin ? { coordinator_id: editForm.coordinator_id || null } : {}),
    });
    setEditSaving(false);
    if (result.error) {
      setEditError(result.error);
      return;
    }
    setEditTarget(null);
    notify('Student updated.');
  };

  const resetImport = () => {
    setPreview([]);
    setImportFileName('');
    setImportError('');
    setImporting(false);
    setSendImportEmails(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCsvFile = async (file: File | null) => {
    if (!file) return;
    setImportError('');
    setImportFileName(file.name);
    try {
      const parsed = await parseCsvFile(file);
      if (parsed.length === 0) {
        setPreview([]);
        setImportError('No rows found in this CSV file.');
        return;
      }

      const existingEmails = new Set(students.map((s) => s.email.toLowerCase()));
      const seenEmails = new Set<string>();

      const rows: PreviewRow[] = parsed.map((rec, index) => {
        const errors: string[] = [];
        const first = rec.first_name ?? '';
        const last = rec.last_name ?? '';
        const email = (rec.email ?? '').toLowerCase();
        const cohort = rec.cohort || null;
        const cfn = (rec.coordinator_first_name ?? '').trim();
        const cln = (rec.coordinator_last_name ?? '').trim();

        if (!first) errors.push('Missing first name');
        if (!last) errors.push('Missing last name');
        if (!email) errors.push('Missing email');
        else if (!EMAIL_RE.test(email)) errors.push('Invalid email');
        else if (existingEmails.has(email)) errors.push('Student email already exists');
        else if (seenEmails.has(email)) errors.push('Duplicate email in CSV');
        if (email) seenEmails.add(email);

        let coordinatorId: string | null = null;
        let coordinatorLabel = '';
        if (!cfn || !cln) {
          errors.push('Missing coordinator name');
        } else {
          const match = coordinators.find(
            (c) =>
              c.first_name.trim().toLowerCase() === cfn.toLowerCase() &&
              c.last_name.trim().toLowerCase() === cln.toLowerCase(),
          );
          if (!match) {
            errors.push(`Unmatched coordinator: ${cfn} ${cln}`);
          } else if (match.status !== 'ACTIVE') {
            errors.push(`Coordinator is not active: ${cfn} ${cln}`);
          } else {
            coordinatorId = match.id;
            coordinatorLabel = `${match.first_name} ${match.last_name}`;
          }
        }

        return {
          row: index + 1,
          first_name: first,
          last_name: last,
          email,
          cohort,
          coordinator_first_name: cfn,
          coordinator_last_name: cln,
          coordinator_id: coordinatorId,
          coordinator_label: coordinatorLabel,
          errors,
        };
      });

      setPreview(rows);
    } catch (err) {
      setPreview([]);
      setImportError(err instanceof Error ? err.message : 'Failed to parse CSV file.');
    }
  };

  const invalidCount = preview.filter((r) => r.errors.length > 0).length;
  const validCount = preview.length - invalidCount;

  const handleImportCommit = async () => {
    if (!profile?.organization_id) return;
    if (preview.length === 0 || invalidCount > 0 || validCount === 0) return;

    setImporting(true);
    const rows = preview.map((r) => ({
      first_name: r.first_name,
      last_name: r.last_name,
      email: r.email,
      cohort: r.cohort,
      coordinator_id: r.coordinator_id,
    }));
    const result = await bulkCreateStudents(rows);
    if (result.error) {
      setImporting(false);
      setImportError(result.error);
      return;
    }

    await recordImportBatch({
      importType: 'STUDENTS',
      organizationId: profile.organization_id,
      totalRows: preview.length,
      matchedRows: result.inserted,
      failedRows: preview.length - result.inserted,
    });

    let emailNote = ' No submission emails were sent. Use Copy Link or Resend when ready.';
    if (sendImportEmails && result.ids.length > 0) {
      const emailResult = await sendLinkReminders(result.ids);
      if (emailResult.error) {
        emailNote = ` Link emails were not sent (${emailResult.error}). Use Copy Link to share manually.`;
      } else {
        emailNote = ` Link emails sent: ${emailResult.sent}.`;
      }
    }

    setImporting(false);
    setImportOpen(false);
    resetImport();
    notify(`Imported ${result.inserted} student${result.inserted === 1 ? '' : 's'}.${emailNote}`);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      {/* Add Student Modal */}
      {addOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Add Student
                </h3>
              </div>
              <button
                onClick={() => setAddOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Cohort
                  </label>
                  <input
                    type="text"
                    value={addForm.cohort}
                    onChange={(e) => setAddForm({ ...addForm, cohort: e.target.value })}
                    placeholder="e.g. 2026 Intake"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Coordinator
                  </label>
                  <select
                    value={addForm.coordinator_id}
                    onChange={(e) => setAddForm({ ...addForm, coordinator_id: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  >
                    <option value="">Unassigned</option>
                    {activeCoordinators.map((coordinator) => (
                      <option key={coordinator.id} value={coordinator.id}>
                        {coordinator.first_name} {coordinator.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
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
                  Add Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Edit Student
                </h3>
              </div>
              <button
                onClick={() => setEditTarget(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              {editError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {editError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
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
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Cohort
                  </label>
                  <input
                    type="text"
                    value={editForm.cohort}
                    onChange={(e) => setEditForm({ ...editForm, cohort: e.target.value })}
                    placeholder="e.g. 2026 Intake"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                {isOrgAdmin ? (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Coordinator
                    </label>
                    <select
                      value={editForm.coordinator_id}
                      onChange={(e) => setEditForm({ ...editForm, coordinator_id: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                    >
                      <option value="">Unassigned</option>
                      {activeCoordinators.map((coordinator) => (
                        <option key={coordinator.id} value={coordinator.id}>
                          {coordinator.first_name} {coordinator.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Coordinator
                    </label>
                    <div className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-600">
                      {editTarget.coordinator
                        ? `${editTarget.coordinator.first_name} ${editTarget.coordinator.last_name}`.trim()
                        : 'Unassigned'}
                    </div>
                  </div>
                )}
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
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {editSaving && <Loader2 size={16} className="animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <div>
                  <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                    Import Students CSV
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Columns: first_name, last_name, email, cohort, coordinator_first_name, coordinator_last_name. Emails are not sent unless you enable the option below.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setImportOpen(false);
                  resetImport();
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {importError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {importError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 cursor-pointer">
                  <FileSpreadsheet size={16} />
                  Choose CSV file
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => void handleCsvFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvTemplate(
                      'students-template.csv',
                      [
                        'first_name',
                        'last_name',
                        'email',
                        'cohort',
                        'coordinator_first_name',
                        'coordinator_last_name',
                      ],
                      ['Thabo', 'Molefe', 'thabo@example.com', '2026 Intake', 'Naledi', 'Khumalo'],
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-50"
                >
                  <Download size={16} /> Download template
                </button>
                {importFileName && (
                  <span className="text-xs font-semibold text-gray-500">{importFileName}</span>
                )}
              </div>

              {preview.length > 0 && (
                <>
                  <div className="flex flex-wrap gap-3 text-xs font-bold">
                    <span className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-600">
                      {preview.length} row{preview.length === 1 ? '' : 's'}
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-green-50 text-green-700">
                      {validCount} ready
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-full ${
                        invalidCount > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {invalidCount} flagged
                    </span>
                  </div>

                  {invalidCount > 0 && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 text-amber-800 text-xs font-medium px-4 py-3 rounded-xl">
                      <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                      <span>
                        Fix the flagged rows before importing. Unmatched coordinators must exist and be
                        active in your organization.
                      </span>
                    </div>
                  )}

                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                          <th className="px-4 py-2.5">#</th>
                          <th className="px-4 py-2.5">Student</th>
                          <th className="px-4 py-2.5">Email</th>
                          <th className="px-4 py-2.5">Cohort</th>
                          <th className="px-4 py-2.5">Coordinator</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.map((row) => (
                          <tr
                            key={row.row}
                            className={`border-b border-gray-50 last:border-0 ${
                              row.errors.length > 0 ? 'bg-red-50/40' : ''
                            }`}
                          >
                            <td className="px-4 py-2.5 text-xs text-gray-400">{row.row}</td>
                            <td className="px-4 py-2.5 font-semibold text-gray-900">
                              {row.first_name} {row.last_name}
                            </td>
                            <td className="px-4 py-2.5 text-gray-600">{row.email || '—'}</td>
                            <td className="px-4 py-2.5 text-gray-600">{row.cohort || '—'}</td>
                            <td className="px-4 py-2.5 text-gray-600">
                              {row.coordinator_label || (
                                <span className="text-red-600 font-semibold">
                                  {row.coordinator_first_name} {row.coordinator_last_name}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {row.errors.length === 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-black uppercase">
                                  <CheckCircle2 size={12} /> Ready
                                </span>
                              ) : (
                                <span className="inline-flex items-start gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold">
                                  <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                                  {row.errors.join('; ')}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <label className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendImportEmails}
                  onChange={(e) => setSendImportEmails(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  <span className="block text-sm font-bold text-gray-900">Email submission links after import</span>
                  <span className="block text-xs text-gray-500 mt-0.5">
                    Off by default. Enable only if you want imported students emailed immediately; otherwise use Copy Link or Resend later.
                  </span>
                </span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button
                type="button"
                onClick={() => {
                  setImportOpen(false);
                  resetImport();
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || preview.length === 0 || invalidCount > 0 || validCount === 0}
                onClick={() => void handleImportCommit()}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {importing && <Loader2 size={16} className="animate-spin" />}
                Import {validCount} student{validCount === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {isOrgAdmin ? 'Student Management' : 'My Students'}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {isOrgAdmin
              ? 'Manage students across cohorts and coordinators'
              : 'Students assigned to you. Copy or resend their submission links.'}
          </p>
        </div>
        <div className="flex gap-2">
          <ExportMenu
            title="Students"
            subtitle={isOrgAdmin ? 'All students in your organization view' : 'Students assigned to you'}
            fileName="students"
            orgName={organization?.name}
            orgLogoUrl={organization?.logo_url}
            headers={['Student', 'Email', 'Coordinator', 'Cohort', 'Submissions', 'Avg Score %', 'Wellness', 'Risk', 'Last Submission', 'Status']}
            rows={studentExportRows}
            disabled={displayedStudents.length === 0}
          />
          {isOrgAdmin && (
            <>
              <button
                onClick={() => {
                  setImportOpen(true);
                  resetImport();
                }}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors shadow-sm"
              >
                <Upload size={16} /> Import CSV
              </button>
              <button
                onClick={() => setAddOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
              >
                <Plus size={16} /> Add Student
              </button>
            </>
          )}
        </div>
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
        >
          {isOrgAdmin && (
            <div className="rounded-xl border border-gray-100 p-4 space-y-3">
              <p className="text-[10px] font-black uppercase text-gray-400">Reassign coordinator</p>
              <div className="flex flex-wrap items-center gap-2">
                <select value={detailsCoordinatorId} onChange={(e) => setDetailsCoordinatorId(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm flex-1 min-w-[220px]">
                  <option value="">Unassigned</option>
                  {activeCoordinators.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
                </select>
                <button onClick={() => void handleReassign()} disabled={reassigning} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold disabled:opacity-60">{reassigning ? 'Saving…' : 'Reassign'}</button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button onClick={() => { openEdit(detailsStudent); setDetailsStudent(null); }} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50">Edit</button>
            <button onClick={() => void handleCopyLink(detailsStudent)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50">Copy link</button>
            <button onClick={() => void handleResend(detailsStudent)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700">Resend link</button>
          </div>
        </StudentDetailModal>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={displayedStudents.length} icon={Users} color="blue" hint="Students matching the current filters." />
        <StatCard label="Submitted" value={submittedCount} icon={CheckCircle2} color="green" hint="Students with at least one submission." />
        <StatCard label="Pending" value={pendingCount} icon={Clock} color="orange" hint="Students who have not submitted yet." />
        {isOrgAdmin ? (
          <StatCard
            label="Active Coordinators"
            value={activeCoordinators.length}
            icon={GraduationCap}
            color="purple"
            hint="Coordinators who can currently manage students."
          />
        ) : (
          <StatCard label="Updates Received" value={submissions.length} icon={CheckCircle2} color="purple" hint="Submission updates across your students." />
        )}
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students by name, email or cohort..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
          />
        </div>
        <select
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
          className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
        >
          <option value="All Cohorts">All Cohorts</option>
          {cohorts.map((cohort) => (
            <option key={cohort} value={cohort}>
              {cohort}
            </option>
          ))}
        </select>
        {isOrgAdmin && (
          <select
            value={coordinatorFilter}
            onChange={(e) => setCoordinatorFilter(e.target.value)}
            className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
          >
            <option value="All Coordinators">All Coordinators</option>
            {coordinators.map((coordinator) => (
              <option key={coordinator.id} value={coordinator.id}>
                {coordinator.first_name} {coordinator.last_name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {displayedStudents.length === 0 ? (
          <div className="px-6 py-16 text-center text-gray-400 text-sm font-medium">
            {students.length === 0
              ? isOrgAdmin
                ? 'No students yet. Add one or import a CSV to get started.'
                : 'No students have been assigned to you yet.'
              : 'No students match your filters.'}
          </div>
        ) : (
          <>
          {selectedIds.size > 0 && (
            <div className="px-6 py-3 bg-blue-50 border-b border-blue-100 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-blue-700">
                {selectedIds.size} student{selectedIds.size === 1 ? '' : 's'} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => void handleBulkEmail()}
                  disabled={bulkEmailing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
                >
                  {bulkEmailing && <Loader2 size={14} className="animate-spin" />}
                  <Send size={14} /> Email Links
                </button>
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-100"
                >
                  Clear
                </button>
                <button
                  onClick={() => void handleBulkDelete()}
                  disabled={bulkDeleting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60"
                >
                  {bulkDeleting && <Loader2 size={14} className="animate-spin" />}
                  <Trash2 size={14} /> Delete Selected
                </button>
              </div>
            </div>
          )}
          <div className="overflow-hidden">
            <table className="w-full text-xs text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3">Student</th>
                  {isOrgAdmin && <th className="px-6 py-3">Coordinator</th>}
                  <th className="px-6 py-3">Cohort</th>
                  <th className="px-6 py-3">Subs</th>
                  <th className="px-6 py-3">Avg</th>
                  <th className="px-6 py-3">Wellness</th>
                  <th className="px-6 py-3">Risk</th>
                  <th className="px-6 py-3">Last submission</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.map((student) => {
                  const latest = latestByStudent.get(student.id);
                  const performance = paginatedPerformance.get(student.id);
                  const name = fullName(student);
                  const coordinator = student.coordinator;
                  const risk = performance ? riskBand(performance.averageMark) : 'NO_DATA';
                  const reminderCount = pendingReminderCount(student);
                  const reminderPending = hasPendingReminderSubmission(student, latest?.submitted_at);
                  const status = reminderPending
                    ? reminderCount > 1
                      ? 'Missing'
                      : 'Reminder sent'
                    : latest
                      ? 'Submitted'
                      : 'Pending';
                  return (
                    <tr
                      key={student.id}
                      onClick={() => openDetails(student)}
                      className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(student.id)}
                          onChange={() => toggleSelect(student.id)}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1E71B8&color=fff`}
                            alt={name}
                            className="h-9 w-9 rounded-lg object-cover border border-gray-100 shrink-0"
                          />
                          <div className="leading-tight min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate">{name}</p>
                            <p className="text-xs text-gray-400 truncate">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      {isOrgAdmin && (
                        <td className="px-6 py-4 text-sm">
                          {coordinator ? (
                            <span className="font-medium text-gray-700">
                              {coordinator.first_name} {coordinator.last_name}
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wide">
                              Unassigned
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-6 py-4 text-sm text-gray-600 whitespace-normal">{student.cohort || '—'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">{performance?.totalSubmissions ?? 0}</td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-black text-gray-900">
                          {performance?.averageMark !== null && performance?.averageMark !== undefined ? `${performance.averageMark.toFixed(1)}%` : '—'}
                        </span>
                        {performance?.averageMark !== null && performance?.averageMark !== undefined && (
                          <span className="block text-[10px] font-bold text-gray-400 uppercase">{riskLabel(performance.averageMark)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-700 whitespace-normal">
                        {performance?.latestWellnessRating !== null && performance?.latestWellnessRating !== undefined ? `${performance.latestWellnessRating}/5` : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${RISK_META[risk].badge}`}>
                          {RISK_META[risk].label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-gray-500 whitespace-normal">
                        {latest ? formatDate(latest.submitted_at) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        {status === 'Missing' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-wide">
                            <AlertTriangle size={12} /> Missing
                          </span>
                        ) : status === 'Reminder sent' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wide">
                            <Send size={12} /> Reminder sent
                          </span>
                        ) : status === 'Submitted' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-[10px] font-black uppercase tracking-wide">
                            <CheckCircle2 size={12} /> Submitted
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 text-[10px] font-black uppercase tracking-wide">
                            <Clock size={12} /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openDetails(student)}
                            title="View profile & marks"
                            className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <Eye size={16} />
                          </button>
                          <div className="relative">
                            <button
                              onClick={() => setActionsMenuId(actionsMenuId === student.id ? null : student.id)}
                              title="More actions"
                              className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            >
                              <MoreVertical size={16} />
                            </button>
                            {actionsMenuId === student.id && (
                              <>
                                <button
                                  className="fixed inset-0 z-40 cursor-default"
                                  onClick={() => setActionsMenuId(null)}
                                  aria-label="Close actions"
                                />
                                <div className="absolute right-0 top-full mt-1 z-50 w-44 rounded-xl border border-gray-100 bg-white shadow-xl py-1.5">
                                  <button
                                    onClick={() => { setActionsMenuId(null); void handleCopyLink(student); }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                                  >
                                    <Copy size={14} /> Copy submission link
                                  </button>
                                  <button
                                    onClick={() => { setActionsMenuId(null); void handleResend(student); }}
                                    disabled={resendingId === student.id}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                  >
                                    {resendingId === student.id ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                    Resend link email
                                  </button>
                                  <button
                                    onClick={() => { setActionsMenuId(null); openEdit(student); }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                                  >
                                    <Pencil size={14} /> Edit student
                                  </button>
                                  <button
                                    onClick={() => { setActionsMenuId(null); void handleDelete(student); }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 size={14} /> Delete student
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-gray-500">
                Page {safePage} of {totalPages} · {displayedStudents.length} students
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
};
