import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import type {
  OrgMatrixRow,
  Organization,
  Profile,
  StaffMessage,
  StudentRecord,
  StudentWithCoordinator,
  SubmissionWithStudent,
} from '../types';

// ---------------------------------------------------------------------------
// Generic subscription store
// ---------------------------------------------------------------------------
type Listener<T> = (data: T) => void;

function createStore<T>(initial: T) {
  let current: T = initial;
  const listeners = new Set<Listener<T>>();

  return {
    subscribe(listener: Listener<T>) {
      listener(current);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getData(): T {
      return current;
    },
    set(next: T) {
      current = next;
      listeners.forEach((listener) => listener(current));
    },
  };
}

const studentsStore = createStore<StudentWithCoordinator[]>([]);
const submissionsStore = createStore<SubmissionWithStudent[]>([]);
const coordinatorsStore = createStore<Profile[]>([]);
const organizationsStore = createStore<OrgMatrixRow[]>([]);
const staffMessagesStore = createStore<StaffMessage[]>([]);

let activeProfile: Profile | null = null;
let realtimeChannel: RealtimeChannel | null = null;

// ---------------------------------------------------------------------------
// Readers
// ---------------------------------------------------------------------------
export async function refreshStudents(): Promise<void> {
  const profile = activeProfile;
  if (!profile) return;

  let query = supabase
    .from('students')
    .select(
      '*, coordinator:profiles!students_coordinator_id_fkey(id, first_name, last_name, email)',
    )
    .order('created_at', { ascending: false });

  // Explicit scoping in addition to RLS.
  if (profile.role === 'COORDINATOR') {
    query = query.eq('coordinator_id', profile.id);
  } else if (profile.role === 'ORG_ADMIN') {
    query = query.eq('organization_id', profile.organization_id);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Failed to load students:', error.message);
    return;
  }
  studentsStore.set((data ?? []) as unknown as StudentWithCoordinator[]);
}

export async function refreshSubmissions(): Promise<void> {
  const profile = activeProfile;
  if (!profile) return;

  let query = supabase
    .from('student_submissions')
    .select(
      '*, student:students!student_submissions_student_id_fkey(id, first_name, last_name, email, cohort, coordinator_id)',
    )
    .order('submitted_at', { ascending: false })
    .limit(500);

  // Explicit scoping in addition to RLS.
  if (profile.role === 'ORG_ADMIN') {
    query = query.eq('organization_id', profile.organization_id);
  } else if (profile.role === 'COORDINATOR') {
    query = query.eq('student.coordinator_id', profile.id);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Failed to load submissions:', error.message);
    return;
  }
  submissionsStore.set((data ?? []) as unknown as SubmissionWithStudent[]);
}

export async function refreshCoordinators(): Promise<void> {
  const profile = activeProfile;
  if (!profile || profile.role === 'COORDINATOR') {
    coordinatorsStore.set([]);
    return;
  }

  let query = supabase
    .from('profiles')
    .select('*')
    .eq('role', 'COORDINATOR')
    .order('first_name', { ascending: true });

  if (profile.role === 'ORG_ADMIN') {
    query = query.eq('organization_id', profile.organization_id);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Failed to load coordinators:', error.message);
    return;
  }
  coordinatorsStore.set((data ?? []) as Profile[]);
}

export async function refreshOrganizations(): Promise<void> {
  if (!activeProfile) return;

  const [orgsRes, profilesRes, studentsRes] = await Promise.all([
    supabase.from('organizations').select('*').order('name', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, organization_id, role, first_name, last_name, email, status'),
    supabase.from('students').select('id, organization_id, coordinator_id'),
  ]);

  if (orgsRes.error) console.error('Failed to load organizations:', orgsRes.error.message);

  const orgs = (orgsRes.data ?? []) as Organization[];
  const profiles = (profilesRes.data ?? []) as Pick<
    Profile,
    'id' | 'organization_id' | 'role' | 'first_name' | 'last_name' | 'email' | 'status'
  >[];
  const students = (studentsRes.data ?? []) as Pick<
    StudentRecord,
    'id' | 'organization_id' | 'coordinator_id'
  >[];

  const rows: OrgMatrixRow[] = orgs.map((org) => {
    const admin = profiles.find(
      (p) => p.organization_id === org.id && p.role === 'ORG_ADMIN',
    );
    const coordinatorCount = profiles.filter(
      (p) => p.organization_id === org.id && p.role === 'COORDINATOR',
    ).length;
    const studentCount = students.filter((s) => s.organization_id === org.id).length;

    return {
      ...org,
      admin_name: admin ? `${admin.first_name} ${admin.last_name}`.trim() : null,
      admin_email: admin?.email ?? null,
      coordinator_count: coordinatorCount,
      student_count: studentCount,
    };
  });

  organizationsStore.set(rows);
}

export async function refreshStaffMessages(): Promise<void> {
  const profile = activeProfile;
  if (!profile || (profile.role !== 'ORG_ADMIN' && profile.role !== 'COORDINATOR')) {
    staffMessagesStore.set([]);
    return;
  }

  const { data, error } = await supabase
    .from('staff_messages')
    .select('*')
    .eq('organization_id', profile.organization_id)
    .or(`sender_id.eq.${profile.id},recipient_id.eq.${profile.id}`)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    console.error('Failed to load staff messages:', error.message);
    return;
  }
  staffMessagesStore.set((data ?? []) as StaffMessage[]);
}

export async function refreshAll(): Promise<void> {
  await Promise.all([
    refreshStudents(),
    refreshSubmissions(),
    refreshCoordinators(),
    refreshOrganizations(),
    refreshStaffMessages(),
  ]);
}

// ---------------------------------------------------------------------------
// Realtime
// ---------------------------------------------------------------------------
function startRealtime(): void {
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  realtimeChannel = supabase
    .channel('geniusup-multi-tenant')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'student_submissions' },
      () => {
        void refreshSubmissions();
      },
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, () => {
      void refreshStudents();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'organizations' }, () => {
      void refreshOrganizations();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
      void refreshCoordinators();
      void refreshOrganizations();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'staff_messages' }, () => {
      void refreshStaffMessages();
    })
    .subscribe();
}

export function initializeGlobalStateForUser(profile: Profile): void {
  activeProfile = profile;
  void refreshAll();
  startRealtime();
}

export function clearGlobalState(): void {
  activeProfile = null;
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  studentsStore.set([]);
  submissionsStore.set([]);
  coordinatorsStore.set([]);
  organizationsStore.set([]);
}

// ---------------------------------------------------------------------------
// Subscriptions / getters
// ---------------------------------------------------------------------------
export const subscribeToStudents = studentsStore.subscribe;
export const getGlobalStudents = studentsStore.getData;

export const subscribeToSubmissions = submissionsStore.subscribe;
export const getGlobalSubmissions = submissionsStore.getData;

export const subscribeToCoordinators = coordinatorsStore.subscribe;
export const getGlobalCoordinators = coordinatorsStore.getData;

export const subscribeToOrganizations = organizationsStore.subscribe;
export const getGlobalOrganizations = organizationsStore.getData;

export const subscribeToStaffMessages = staffMessagesStore.subscribe;
export const getGlobalStaffMessages = staffMessagesStore.getData;

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------
export interface CreateStudentInput {
  first_name: string;
  last_name: string;
  email: string;
  cohort?: string | null;
  coordinator_id?: string | null;
}

export async function createStudent(
  input: CreateStudentInput,
): Promise<{ data?: StudentRecord; error?: string }> {
  if (!activeProfile?.organization_id) return { error: 'Organization not found for this account.' };

  const { data, error } = await supabase
    .from('students')
    .insert({
      organization_id: activeProfile.organization_id,
      coordinator_id: input.coordinator_id ?? null,
      first_name: input.first_name.trim(),
      last_name: input.last_name.trim(),
      email: input.email.trim().toLowerCase(),
      cohort: input.cohort?.trim() || null,
    })
    .select('*')
    .single();

  if (error) return { error: error.message };
  await refreshStudents();
  await refreshOrganizations();
  return { data: data as StudentRecord };
}

export async function updateStudent(
  studentId: string,
  patch: Partial<Pick<StudentRecord, 'first_name' | 'last_name' | 'email' | 'cohort' | 'coordinator_id'>>,
): Promise<{ error?: string }> {
  const { error } = await supabase.from('students').update(patch).eq('id', studentId);
  if (error) return { error: error.message };
  await refreshStudents();
  return {};
}

export async function deleteStudent(studentId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('students').delete().eq('id', studentId);
  if (error) return { error: error.message };
  await refreshStudents();
  await refreshOrganizations();
  return {};
}

export async function bulkCreateStudents(
  rows: {
    first_name: string;
    last_name: string;
    email: string;
    cohort: string | null;
    coordinator_id: string | null;
  }[],
): Promise<{ inserted: number; ids: string[]; error?: string }> {
  if (!activeProfile?.organization_id) return { inserted: 0, ids: [], error: 'Organization not found.' };
  if (rows.length === 0) return { inserted: 0, ids: [] };

  const { data, error } = await supabase
    .from('students')
    .insert(
      rows.map((row) => ({
        organization_id: activeProfile!.organization_id,
        coordinator_id: row.coordinator_id,
        first_name: row.first_name.trim(),
        last_name: row.last_name.trim(),
        email: row.email.trim().toLowerCase(),
        cohort: row.cohort,
      })),
    )
    .select('id');

  if (error) return { inserted: 0, ids: [], error: error.message };

  await refreshStudents();
  await refreshOrganizations();
  const ids = (data ?? []).map((row) => (row as { id: string }).id);
  return { inserted: ids.length, ids };
}

export async function updateOrganization(
  organizationId: string,
  patch: Partial<Pick<Organization, 'name' | 'slug' | 'logo_url' | 'is_active' | 'auto_reminders_enabled' | 'auto_reminders_day'>>,
): Promise<{ error?: string }> {
  const { error } = await supabase
    .from('organizations')
    .update(patch)
    .eq('id', organizationId);
  if (error) return { error: error.message };
  await refreshOrganizations();
  return {};
}

export async function recordImportBatch(params: {
  importType: 'ORGANIZATIONS' | 'STUDENTS';
  organizationId: string | null;
  totalRows: number;
  matchedRows: number;
  failedRows: number;
}): Promise<void> {
  const { error } = await supabase.from('csv_import_batches').insert({
    import_type: params.importType,
    organization_id: params.organizationId,
    uploaded_by: activeProfile?.id ?? null,
    total_rows: params.totalRows,
    matched_rows: params.matchedRows,
    failed_rows: params.failedRows,
  });
  if (error) console.error('Failed to record import batch:', error.message);
}

export async function sendStaffMessage(
  recipientId: string,
  body: string,
): Promise<{ error?: string }> {
  const profile = activeProfile;
  if (!profile?.organization_id) return { error: 'Organization not found for this account.' };
  const text = body.trim();
  if (!text) return { error: 'Message cannot be empty.' };

  const { error } = await supabase.from('staff_messages').insert({
    organization_id: profile.organization_id,
    sender_id: profile.id,
    recipient_id: recipientId,
    body: text.slice(0, 4000),
  });
  if (error) return { error: error.message };
  await refreshStaffMessages();
  return {};
}

export async function editStaffMessage(messageId: string, body: string): Promise<{ error?: string }> {
  const text = body.trim();
  if (!text) return { error: 'Message cannot be empty.' };
  const { error } = await supabase
    .from('staff_messages')
    .update({ body: text.slice(0, 4000), edited_at: new Date().toISOString() })
    .eq('id', messageId);
  if (error) return { error: error.message };
  await refreshStaffMessages();
  return {};
}

export async function deleteStaffMessage(messageId: string): Promise<{ error?: string }> {
  const { error } = await supabase
    .from('staff_messages')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', messageId);
  if (error) return { error: error.message };
  await refreshStaffMessages();
  return {};
}

export async function markStaffMessagesRead(messageIds: string[]): Promise<void> {
  if (messageIds.length === 0) return;
  const { error } = await supabase.rpc('mark_staff_messages_read', { p_ids: messageIds });
  if (error) console.error('Failed to mark staff messages read:', error.message);
  await refreshStaffMessages();
}

export async function sendLinkReminders(
  studentIds: string[],
): Promise<{ sent: number; failed: number; skipped: number; error?: string }> {
  const { data, error } = await supabase.functions.invoke('send-submission-reminders', {
    body: { student_ids: studentIds, origin: window.location.origin },
  });
  if (error) {
    let message = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const parsed = await ctx.json();
        if (parsed?.error) message = parsed.error;
      }
    } catch {
      // ignore
    }
    return { sent: 0, failed: studentIds.length, skipped: 0, error: message };
  }
  if (data?.error) {
    return { sent: 0, failed: studentIds.length, skipped: 0, error: data.error };
  }
  return {
    sent: data?.sent ?? 0,
    failed: data?.failed ?? 0,
    skipped: data?.skipped ?? 0,
    error: data?.provider_error ?? undefined,
  };
}

export async function uploadOrgLogo(
  organizationId: string,
  file: File,
): Promise<{ url?: string; error?: string }> {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'png';
  const path = `${organizationId}/logo-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from('org-logos')
    .upload(path, file, { upsert: true, cacheControl: '3600' });
  if (uploadError) return { error: uploadError.message };

  const { data } = supabase.storage.from('org-logos').getPublicUrl(path);
  const url = data.publicUrl;
  const { error: updateError } = await updateOrganization(organizationId, { logo_url: url });
  if (updateError) return { error: updateError };
  return { url };
}

// Helpers shared by views
export function getStudentFullName(student: Pick<StudentRecord, 'first_name' | 'last_name'>): string {
  return `${student.first_name} ${student.last_name}`.trim();
}

export function submissionLink(token: string): string {
  return `${window.location.origin}/submit/${token}`;
}

export interface StudentPerformance {
  studentId: string;
  totalSubmissions: number;
  latestSubmission?: SubmissionWithStudent | null;
  subjects: SubjectMark[];
  assessments: AssessmentMark[];
  wellnessRating: number | null;
  latestWellnessRating: number | null;
  averageMark: number | null;
  lastMarkDate?: string | null;
}

export interface SubjectMark {
  subject: string;
  mark: number;
  latest: boolean;
}

export interface AssessmentMark {
  subject: string;
  assessment_type: string | null;
  mark: number;
  weight: number;
  date: string | null;
  latest: boolean;
}

function numeric(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function assessmentRows(raw: unknown): AssessmentMark[] {
  if (!Array.isArray(raw)) return [];
  const rows: AssessmentMark[] = [];
  raw.forEach((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const mark = numeric(item.mark ?? item.percentage ?? item.score);
    if (mark === null) return;
    rows.push({
      subject: String(item.subject ?? '').trim() || 'Unknown',
      assessment_type: String(item.assessment_type ?? item.type ?? '').trim() || null,
      mark,
      weight: Math.max(0, numeric(item.weight) ?? 0),
      date: item.date ? String(item.date) : null,
      latest: false,
    });
  });
  return rows;
}

function weightedSubjectMarks(assessments: AssessmentMark[]): SubjectMark[] {
  const map = new Map<string, { weighted: number; weight: number; count: number; sum: number }>();
  assessments.forEach((a) => {
    const entry = map.get(a.subject) ?? { weighted: 0, weight: 0, count: 0, sum: 0 };
    entry.weighted += a.mark * (a.weight > 0 ? a.weight : 1);
    entry.weight += a.weight > 0 ? a.weight : 1;
    entry.count += 1;
    entry.sum += a.mark;
    map.set(a.subject, entry);
  });
  return Array.from(map.entries()).map(([subject, entry]) => ({
    subject,
    mark: entry.weight > 0 ? entry.weighted / entry.weight : entry.sum / entry.count,
    latest: false,
  }));
}

function extractMarks(submission: SubmissionWithStudent): {
  subjects: SubjectMark[];
  assessments: AssessmentMark[];
  wellness: number | null;
} {
  const marks = submission.marks_json ?? {};
  const wellness = numeric(marks.wellness_rating);
  const assessments = assessmentRows(marks.assessments);
  let subjects: SubjectMark[] = [];

  if (assessments.length > 0) {
    subjects = weightedSubjectMarks(assessments);
  } else if (Array.isArray(marks.subjects)) {
    subjects = marks.subjects.map((s) => {
      const entry = s as { subject?: string; mark?: unknown };
      return {
        subject: String(entry.subject ?? '').trim() || 'Unknown',
        mark: numeric(entry.mark) ?? 0,
        latest: false,
      };
    });
  }

  return { subjects, assessments, wellness };
}

export function groupSubmissionsByStudent(
  submissions: SubmissionWithStudent[],
): Map<string, SubmissionWithStudent[]> {
  const map = new Map<string, SubmissionWithStudent[]>();
  submissions.forEach((submission) => {
    const list = map.get(submission.student_id) ?? [];
    list.push(submission);
    map.set(submission.student_id, list);
  });
  return map;
}

export function buildStudentPerformanceFromSubmissions(
  studentId: string,
  studentSubs: SubmissionWithStudent[],
): StudentPerformance {
  const ordered = studentSubs
    .slice()
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
  const latest = ordered[0] ?? null;

  const subjects: SubjectMark[] = [];
  const assessments: AssessmentMark[] = [];
  let wellnessRating: number | null = null;
  let lastMarkDate: string | null = null;
  let lastMarkTime = Number.NEGATIVE_INFINITY;

  ordered.forEach((submission) => {
    const { subjects: subSubjects, assessments: subAssessments, wellness } = extractMarks(submission);
    if (!wellnessRating && wellness) wellnessRating = wellness;
    subAssessments.forEach((a) => {
      assessments.push({ ...a, latest: latest?.id === submission.id });
    });
    subSubjects.forEach((s) => {
      if (!subjects.some((m) => m.subject === s.subject)) {
        subjects.push({ ...s, latest: latest?.id === submission.id });
      }
    });
    const submittedTime = new Date(submission.submitted_at).getTime();
    if (!Number.isNaN(submittedTime) && submittedTime > lastMarkTime) {
      lastMarkTime = submittedTime;
      lastMarkDate = submission.submitted_at;
    }
  });

  const { wellness: latestWell } = latest ? extractMarks(latest) : { wellness: null };
  const marks = subjects.map((s) => s.mark);
  const averageMark = marks.length > 0 && marks.some((m) => m > 0)
    ? marks.reduce((a, b) => a + b, 0) / marks.length
    : null;

  return {
    studentId,
    totalSubmissions: ordered.length,
    latestSubmission: latest,
    subjects,
    assessments,
    wellnessRating,
    latestWellnessRating: latestWell ?? wellnessRating,
    averageMark,
    lastMarkDate: lastMarkDate ?? null,
  };
}

export function buildStudentPerformance(
  studentId: string,
  submissions: SubmissionWithStudent[],
): StudentPerformance {
  return buildStudentPerformanceFromSubmissions(
    studentId,
    submissions.filter((s) => s.student_id === studentId),
  );
}

export function selectStudentsForCoordinatorOrAdmin(
  students: StudentWithCoordinator[],
  coordinators: Profile[],
  profile: Profile,
): StudentWithCoordinator[] {
  if (profile.role === 'COORDINATOR') {
    return students.filter((s) => s.coordinator_id === profile.id);
  }
  if (profile.role === 'ORG_ADMIN') {
    const orgIds = new Set(coordinators.map((c) => c.id));
    return students.filter((s) => s.organization_id === profile.organization_id);
  }
  return students;
}
