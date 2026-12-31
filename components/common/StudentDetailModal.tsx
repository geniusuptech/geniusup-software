import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  FileBarChart,
  GraduationCap,
  HeartPulse,
  Mail,
  MessageSquare,
  Paperclip,
  Send,
  TrendingUp,
  X,
} from 'lucide-react';
import type { StudentWithCoordinator, SubmissionWithStudent } from '../../types';
import type { StudentPerformance } from '../../utils/globalState';
import { hasPendingReminderSubmission, pendingReminderCount } from '../../utils/studentUtils';
import { ExportMenu } from './ExportMenu';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

type DetailTab = 'overview' | 'submissions' | 'evidence';

interface AssessmentEvidence {
  subject?: string;
  assessment_type?: string;
  mark?: number;
  weight?: number;
  date?: string | null;
  proof?: string;
  proof_name?: string;
}

interface EvidenceItem {
  key: string;
  title: string;
  subtitle: string;
  src: string;
}

function formatDateTime(iso: string | null | undefined): string {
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

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function submissionAvg(submission: SubmissionWithStudent): number | null {
  const subjects = submission.marks_json?.subjects;
  if (!Array.isArray(subjects) || subjects.length === 0) return null;
  const values = subjects
    .map((subject) => Number((subject as { mark?: unknown }).mark))
    .filter((value) => !Number.isNaN(value) && value > 0);
  if (!values.length) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function wellnessOf(submission: SubmissionWithStudent): number | null {
  const value = Number(submission.marks_json?.wellness_rating);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function assessmentsOf(submission: SubmissionWithStudent): AssessmentEvidence[] {
  return Array.isArray(submission.marks_json?.assessments)
    ? (submission.marks_json.assessments as AssessmentEvidence[])
    : [];
}

function ProofPreview({ src }: { src: string }) {
  const isImage = src.startsWith('data:image/');
  const isPdf = src.startsWith('data:application/pdf');
  return (
    <div className="mt-3 rounded-xl border border-gray-100 overflow-hidden bg-gray-50">
      {isImage ? (
        <img src={src} alt="Submission evidence" className="max-h-72 w-full object-contain" />
      ) : isPdf ? (
        <object data={src} type="application/pdf" className="h-72 w-full">
          <a href={src} target="_blank" rel="noreferrer" className="block p-4 text-sm font-bold text-[#1E71B8]">Open evidence PDF</a>
        </object>
      ) : (
        <a href={src} target="_blank" rel="noreferrer" className="block p-4 text-sm font-bold text-[#1E71B8]">View evidence</a>
      )}
    </div>
  );
}

function coordinatorDisplay(student: StudentWithCoordinator): string {
  if (!student.coordinator) return 'Unassigned';
  return `${student.coordinator.first_name} ${student.coordinator.last_name}`.trim() || 'Unassigned';
}

interface StudentDetailModalProps {
  student: StudentWithCoordinator;
  performance: StudentPerformance;
  submissions: SubmissionWithStudent[];
  coordinatorName?: string;
  orgName?: string;
  orgLogoUrl?: string | null;
  onClose: () => void;
  children?: React.ReactNode;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  student,
  performance,
  submissions,
  coordinatorName,
  orgName,
  orgLogoUrl,
  onClose,
  children,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const name = `${student.first_name} ${student.last_name}`.trim();
  const cohort = student.cohort?.trim() || 'Unassigned';
  const coordinator = coordinatorName || coordinatorDisplay(student);
  const history = useMemo(
    () => submissions.slice().sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()),
    [submissions],
  );
  const marksTrend = useMemo(
    () => history
      .slice()
      .sort((a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime())
      .map((submission) => ({
        label: formatDate(submission.submitted_at),
        avg: submissionAvg(submission),
        wellness: wellnessOf(submission),
      }))
      .filter((point) => point.avg !== null),
    [history],
  );
  const notes = useMemo(
    () => history.filter((submission) => submission.notes?.trim()),
    [history],
  );
  const subjects = performance.subjects.filter((subject) => subject.mark > 0);
  const evidenceItems = useMemo(() => {
    const items: EvidenceItem[] = [];
    history.forEach((submission) => {
      if (submission.proof) {
        items.push({
          key: `${submission.id}-submission-proof`,
          title: 'Submission proof',
          subtitle: formatDateTime(submission.submitted_at),
          src: submission.proof,
        });
      }
      assessmentsOf(submission).forEach((assessment, index) => {
        if (typeof assessment.proof !== 'string' || !assessment.proof) return;
        items.push({
          key: `${submission.id}-assessment-${index}`,
          title: `${assessment.subject || 'Assessment'} · ${assessment.assessment_type || 'Assessment'}`,
          subtitle: `${formatDateTime(submission.submitted_at)}${assessment.date ? ` · ${formatDate(assessment.date)}` : ''}${assessment.proof_name ? ` · ${assessment.proof_name}` : ''}`,
          src: assessment.proof,
        });
      });
    });
    return items;
  }, [history]);

  const latestSubmission = history[0] ?? null;
  const submissionExportRows = useMemo(
    () => history.map((submission) => {
      const avg = submissionAvg(submission);
      const wellness = wellnessOf(submission);
      const assessments = assessmentsOf(submission);
      const subjectCount = Array.isArray(submission.marks_json?.subjects) ? submission.marks_json.subjects.length : 0;
      const evidenceCount = assessments.filter((a) => a.proof).length + (submission.proof ? 1 : 0);
      return [
        formatDateTime(submission.submitted_at),
        avg !== null ? `${avg.toFixed(1)}%` : '—',
        wellness !== null ? `${wellness}/5` : '—',
        subjectCount,
        assessments.length,
        evidenceCount,
        submission.notes?.trim() ? submission.notes : '—',
      ];
    }),
    [history],
  );
  const latestAvg = latestSubmission ? submissionAvg(latestSubmission) : null;
  const latestWellness = latestSubmission ? wellnessOf(latestSubmission) : null;
  const reminderEmails = pendingReminderCount(student);
  const hasMissingSubmission = hasPendingReminderSubmission(student, latestSubmission?.submitted_at);
  const isRepeatedReminder = reminderEmails > 1;

  const reminderCard = hasMissingSubmission
    ? isRepeatedReminder
      ? {
          title: 'Missing submission',
          description: `${reminderEmails} reminder emails sent without a new submission.`,
          icon: AlertTriangle,
          className: 'border-red-100 bg-red-50/70',
          iconClassName: 'text-red-600',
          titleClassName: 'text-red-700',
        }
      : {
          title: 'Awaiting submission',
          description: 'A reminder email was sent and no submission has been received yet.',
          icon: Send,
          className: 'border-amber-100 bg-amber-50/70',
          iconClassName: 'text-amber-600',
          titleClassName: 'text-amber-700',
        }
    : reminderEmails > 0
      ? {
          title: 'Submission received',
          description: 'The student submitted after the latest reminder email.',
          icon: CheckCircle2,
          className: 'border-green-100 bg-green-50/70',
          iconClassName: 'text-green-600',
          titleClassName: 'text-green-700',
        }
      : {
          title: 'No reminder sent',
          description: performance.totalSubmissions > 0
            ? 'This student has submitted and no reminder is pending.'
            : 'No reminder email has been sent for this student yet.',
          icon: Mail,
          className: 'border-gray-100 bg-gray-50/70',
          iconClassName: 'text-gray-500',
          titleClassName: 'text-gray-700',
        };
  const ReminderIcon = reminderCard.icon;

  const tabs: Array<{ id: DetailTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'submissions', label: 'Submissions', count: history.length },
    { id: 'evidence', label: 'Evidence', count: evidenceItems.length },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[220] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-[#1E71B8] to-[#155c95] text-white flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-white/70">Student profile</p>
            <h3 className="text-2xl font-black mt-1">{name}</h3>
            <p className="text-sm text-white/80 mt-1 break-all">
              {student.email} · {cohort} · {coordinator}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ExportMenu
              title={`${name} submissions`}
              subtitle="Submission history, marks, wellness and notes for this student"
              fileName={`student-${student.id}-submissions`}
              orgName={orgName}
              orgLogoUrl={orgLogoUrl}
              headers={['Submitted', 'Avg Score %', 'Wellness', 'Subjects', 'Assessments', 'Evidence Files', 'Notes']}
              rows={submissionExportRows}
              disabled={history.length === 0}
            />
            <button onClick={onClose} className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors" aria-label="Close">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Submissions', value: String(performance.totalSubmissions), icon: FileBarChart },
              { label: 'Avg score', value: performance.averageMark !== null ? `${performance.averageMark.toFixed(1)}%` : '—', icon: TrendingUp },
              { label: 'Wellness', value: performance.latestWellnessRating !== null ? `${performance.latestWellnessRating}/5` : '—', icon: HeartPulse },
              { label: 'Last submission', value: formatDate(performance.lastMarkDate), icon: CalendarDays },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
                <item.icon size={16} className="text-[#1E71B8]" />
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-2">{item.label}</p>
                <p className="text-xl font-black text-gray-900 mt-1">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
            <div className="space-y-4">
              <div className="rounded-2xl border border-gray-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
                  <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Student details</h4>
                </div>
                <div className="p-5 space-y-4">
                  {[
                    { label: 'Email', value: student.email, icon: Mail },
                    { label: 'Coordinator', value: coordinator, icon: GraduationCap },
                    { label: 'Cohort', value: cohort, icon: FileBarChart },
                    { label: 'Added', value: formatDate(student.created_at), icon: CalendarDays },
                  ].map((item) => (
                    <div key={item.label} className="flex items-start gap-3">
                      <item.icon size={16} className="text-[#1E71B8] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{item.label}</p>
                        <p className="text-sm font-bold text-gray-900 break-words">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${reminderCard.className}`}>
                <div className="flex items-start gap-3">
                  <ReminderIcon size={18} className={`${reminderCard.iconClassName} mt-0.5 shrink-0`} />
                  <div>
                    <h4 className={`text-sm font-black ${reminderCard.titleClassName}`}>{reminderCard.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{reminderCard.description}</p>
                    <div className="mt-3 space-y-1 text-xs font-semibold text-gray-500">
                      <p>Reminder emails: {reminderEmails}</p>
                      <p>Last reminder: {formatDateTime(student.last_reminder_sent_at)}</p>
                      <p>Latest submission: {formatDateTime(latestSubmission?.submitted_at)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 overflow-hidden bg-white">
              <div className="flex items-center gap-1 border-b border-gray-100 bg-gray-50/60 px-3 pt-3 overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black rounded-t-xl border-b-2 transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-[#1E71B8] text-[#1E71B8] bg-white'
                        : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-white/70'
                    }`}
                  >
                    {tab.label}
                    {typeof tab.count === 'number' && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] ${activeTab === tab.id ? 'bg-blue-50 text-[#1E71B8]' : 'bg-gray-200 text-gray-600'}`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="p-4 md:p-5">
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    {latestSubmission && (
                      <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Latest submission</p>
                            <p className="text-sm font-black text-gray-900 mt-1">{formatDateTime(latestSubmission.submitted_at)}</p>
                          </div>
                          <div className="text-right">
                            {latestAvg !== null && <p className="text-lg font-black text-[#1E71B8]">{latestAvg.toFixed(0)}% avg</p>}
                            {latestWellness !== null && <p className="text-xs font-bold text-gray-500">wellness {latestWellness}/5</p>}
                          </div>
                        </div>
                        {latestSubmission.notes && (
                          <p className="text-sm text-gray-600 mt-3 whitespace-pre-wrap">{latestSubmission.notes}</p>
                        )}
                      </div>
                    )}

                    <div className="rounded-2xl border border-gray-100 overflow-hidden">
                      <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3">
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Marks trend</h4>
                          <p className="text-[11px] text-gray-500 mt-1">Average score across this student's submissions.</p>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{marksTrend.length} points</span>
                      </div>
                      <div className="p-4">
                        {marksTrend.length < 2 ? (
                          <p className="text-sm text-gray-400 py-8 text-center">Not enough submissions yet to show a trend.</p>
                        ) : (
                          <div className="h-52">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={marksTrend} margin={{ left: -18, right: 12, top: 10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                                <Tooltip
                                  formatter={(value: number | undefined, name: string) => [name === 'avg' ? `${(value ?? 0).toFixed(1)}%` : `${(value ?? 0).toFixed(1)}/5`, name === 'avg' ? 'Avg score' : 'Wellness']}
                                  labelFormatter={(label) => `Submitted ${label}`}
                                  contentStyle={{ borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 12, fontWeight: 700 }}
                                />
                                <Line type="monotone" dataKey="avg" stroke="#1E71B8" strokeWidth={3} dot={{ r: 3, fill: '#1E71B8' }} activeDot={{ r: 5 }} name="Avg score" connectNulls />
                                <Line type="monotone" dataKey="wellness" stroke="#F59E0B" strokeWidth={2} dot={false} activeDot={{ r: 4 }} name="Wellness" connectNulls yAxisId="wellness" />
                                <YAxis yAxisId="wellness" orientation="right" domain={[0, 5]} hide />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-gray-100 overflow-hidden">
                      <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3">
                        <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Subject performance</h4>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">latest marks</span>
                      </div>
                      <div className="p-4 space-y-3">
                        {subjects.length === 0 ? (
                          <p className="text-sm text-gray-400">No subject marks yet.</p>
                        ) : (
                          subjects.map((subject) => {
                            const pct = Math.max(0, Math.min(100, subject.mark));
                            const color = subject.mark >= 70 ? 'bg-green-500' : subject.mark >= 50 ? 'bg-amber-500' : 'bg-red-500';
                            return (
                              <div key={subject.subject}>
                                <div className="flex items-center justify-between text-sm mb-1">
                                  <span className="font-bold text-gray-800">{subject.subject}</span>
                                  <span className="font-black text-gray-900">{subject.mark.toFixed(0)}%</span>
                                </div>
                                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                                  <div className={`h-full ${color} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-gray-100 overflow-hidden">
                      <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3">
                        <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Student notes</h4>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{notes.length}</span>
                      </div>
                      <div className="divide-y divide-gray-100 max-h-[280px] overflow-y-auto">
                        {notes.length === 0 ? (
                          <p className="p-5 text-sm text-gray-400">No submission notes yet.</p>
                        ) : (
                          notes.map((submission) => (
                            <div key={submission.id} className="p-4">
                              <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                                <MessageSquare size={13} className="text-[#1E71B8]" />
                                {formatDateTime(submission.submitted_at)}
                              </div>
                              <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{submission.notes}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'submissions' && (
                  <div className="space-y-3">
                    {history.length === 0 ? (
                      <p className="text-sm text-gray-400">No submissions yet.</p>
                    ) : (
                      history.map((submission) => {
                        const avg = submissionAvg(submission);
                        const wellness = wellnessOf(submission);
                        const assessments = assessmentsOf(submission);
                        const subjectCount = Array.isArray(submission.marks_json?.subjects) ? submission.marks_json.subjects.length : 0;
                        const evidenceCount = assessments.filter((a) => a.proof).length + (submission.proof ? 1 : 0);
                        return (
                          <div key={submission.id} className="rounded-2xl border border-gray-100 bg-gray-50/50 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-black text-gray-900">{formatDateTime(submission.submitted_at)}</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {subjectCount} subject{subjectCount === 1 ? '' : 's'} · {assessments.length} assessment{assessments.length === 1 ? '' : 's'}
                                  {evidenceCount > 0 ? ` · ${evidenceCount} evidence` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {avg !== null && <span className="text-xs font-black text-[#1E71B8]">{avg.toFixed(0)}% avg</span>}
                                {wellness !== null && <span className="text-xs font-bold text-gray-500">wellness {wellness}/5</span>}
                              </div>
                            </div>

                            {assessments.length > 0 && (
                              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                                {assessments.map((assessment, index) => (
                                  <div key={index} className="rounded-xl border border-gray-100 bg-white px-3 py-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-xs font-black text-gray-900 truncate">{assessment.subject || 'Assessment'}</p>
                                      <p className="text-xs font-black text-[#1E71B8] shrink-0">{Number(assessment.mark ?? 0).toFixed(0)}%</p>
                                    </div>
                                    <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                                      {assessment.assessment_type || 'Assessment'}{assessment.date ? ` · ${formatDate(assessment.date)}` : ''}{assessment.weight ? ` · w${assessment.weight}%` : ''}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {submission.notes && (
                              <p className="text-sm text-gray-600 mt-3 whitespace-pre-wrap">{submission.notes}</p>
                            )}

                            {evidenceCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setActiveTab('evidence')}
                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-black text-[#1E71B8] hover:text-[#155c95]"
                              >
                                <Paperclip size={13} /> View {evidenceCount} evidence file{evidenceCount === 1 ? '' : 's'}
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {activeTab === 'evidence' && (
                  <div className="space-y-4">
                    {evidenceItems.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center">
                        <Paperclip size={22} className="mx-auto text-gray-300" />
                        <p className="text-sm font-bold text-gray-500 mt-3">No evidence uploaded yet.</p>
                        <p className="text-xs text-gray-400 mt-1">Students can attach screenshots/photos/PDFs to each assessment on the submit page.</p>
                      </div>
                    ) : (
                      evidenceItems.map((item) => (
                        <div key={item.key} className="rounded-2xl border border-gray-100 bg-gray-50/50 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-black text-gray-900 truncate">{item.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{item.subtitle}</p>
                            </div>
                            <Paperclip size={15} className="text-[#1E71B8] shrink-0 mt-1" />
                          </div>
                          <ProofPreview src={item.src} />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
