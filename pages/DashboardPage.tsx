import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  FileBarChart,
  ArrowRight,
  Search,
  AlertTriangle,
  TrendingUp,
  Download,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { StudentDetailModal } from '../components/common/StudentDetailModal';
import { ExportMenu } from '../components/common/ExportMenu';
import { useAuth } from '../services/authService';
import type { PageID } from '../components/layout/Sidebar';
import {
  getGlobalCoordinators,
  getGlobalOrganizations,
  getGlobalStudents,
  getGlobalSubmissions,
  subscribeToCoordinators,
  subscribeToOrganizations,
  subscribeToStudents,
  subscribeToSubmissions,
} from '../utils/globalState';
import {
  buildPerfRows,
  cohortBreakdown,
  riskCounts,
  averageScore,
  successRate,
  RISK_META,
  RISK_ORDER,
  riskLabel,
  type RiskBand,
  type PerfRow,
} from '../utils/analytics';
import { exportToExcel } from '../utils/exportUtils';
import { pendingReminderCount } from '../utils/studentUtils';
import type {
  OrgMatrixRow,
  Profile,
  StudentWithCoordinator,
  SubmissionWithStudent,
} from '../types';

function submissionSummary(marks: Record<string, unknown> | null | undefined): string {
  if (!marks || typeof marks !== 'object') return '—';
  const parts: string[] = [];
  const subjects = (marks as { subjects?: unknown }).subjects;
  if (Array.isArray(subjects)) {
    const avgValues = subjects
      .map((s) => Number((s as { mark?: unknown }).mark))
      .filter((n) => !Number.isNaN(n));
    if (avgValues.length > 0) {
      const avg = avgValues.reduce((a, b) => a + b, 0) / avgValues.length;
      parts.push(`${subjects.length} subject${subjects.length === 1 ? '' : 's'} · avg ${avg.toFixed(0)}%`);
    } else {
      parts.push(`${subjects.length} subject${subjects.length === 1 ? '' : 's'}`);
    }
  }
  const wellness = Number((marks as { wellness_rating?: unknown }).wellness_rating);
  if (!Number.isNaN(wellness) && wellness > 0) parts.push(`Wellness ${wellness}/5`);
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const RiskBadge: React.FC<{ band: RiskBand; label?: string }> = ({ band, label }) => (
  <span
    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${RISK_META[band].badge}`}
  >
    {label ?? RISK_META[band].label}
  </span>
);

export const DashboardPage: React.FC<{ onNavigate: (page: PageID) => void }> = ({
  onNavigate,
}) => {
  const { profile, organization } = useAuth();
  const role = profile?.role ?? 'COORDINATOR';

  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());
  const [organizations, setOrganizations] = useState<OrgMatrixRow[]>(getGlobalOrganizations());
  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());
  const [search, setSearch] = useState('');
  const [cohortFilter, setCohortFilter] = useState('All Cohorts');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskBand>('ALL');
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<PerfRow | null>(null);
  const PAGE_SIZE = 10;

  useEffect(() => subscribeToStudents(setStudents), []);
  useEffect(() => subscribeToSubmissions(setSubmissions), []);
  useEffect(() => subscribeToOrganizations(setOrganizations), []);
  useEffect(() => subscribeToCoordinators(setCoordinators), []);

  const submittedStudentIds = useMemo(
    () => new Set(submissions.map((s) => s.student_id)),
    [submissions],
  );

  const pendingStudents = useMemo(
    () => students.filter((s) => !submittedStudentIds.has(s.id)).length,
    [students, submittedStudentIds],
  );
  const missingSubmissions = useMemo(
    () => students.filter((s) => pendingReminderCount(s) > 1).length,
    [students],
  );

  const orgNameById = useMemo(() => {
    const map = new Map<string, string>();
    organizations.forEach((o) => map.set(o.id, o.name));
    return map;
  }, [organizations]);

  const perfRows = useMemo(() => buildPerfRows(students, submissions), [students, submissions]);
  const counts = useMemo(() => riskCounts(perfRows), [perfRows]);
  const cohorts = useMemo(() => cohortBreakdown(perfRows), [perfRows]);
  const avg = useMemo(() => averageScore(perfRows), [perfRows]);
  const success = useMemo(() => successRate(perfRows), [perfRows]);
  const scoredCount = perfRows.filter((r) => r.performance.averageMark !== null).length;

  const cohortOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.cohort?.trim() || 'Unassigned'))).sort(),
    [students],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return perfRows.filter((r) => {
      const name = `${r.student.first_name} ${r.student.last_name}`.toLowerCase();
      if (q && !name.includes(q) && !(r.student.email ?? '').toLowerCase().includes(q)) return false;
      const cohort = r.student.cohort?.trim() || 'Unassigned';
      if (cohortFilter !== 'All Cohorts' && cohort !== cohortFilter) return false;
      if (riskFilter !== 'ALL' && r.risk !== riskFilter) return false;
      return true;
    });
  }, [perfRows, search, cohortFilter, riskFilter]);

  useEffect(() => setPage(1), [search, cohortFilter, riskFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRows, safePage],
  );

  const title =
    role === 'SUPER_ADMIN'
      ? 'Platform Overview'
      : role === 'ORG_ADMIN'
        ? 'Organization Dashboard'
        : 'Coordinator Dashboard';

  const subtitle =
    role === 'SUPER_ADMIN'
      ? 'Monitor organizations and onboarding activity at a glance'
      : role === 'ORG_ADMIN'
        ? 'Track students, coordinators, and live submissions across your organization'
        : 'Your assigned students and their latest submissions';

  const handleExport = () => {
    const summary = [
      ['GeniusUp Performance Report'],
      ['Generated', new Date().toLocaleString()],
      ['Scope', role === 'COORDINATOR' ? 'My students' : 'Organization'],
      [],
      ['Metric', 'Value'],
      ['Total Students', students.length],
      ['Average Score %', avg !== null ? avg.toFixed(1) : '—'],
      ['Success Rate % (>=50)', success !== null ? success.toFixed(1) : '—'],
      ['Total Submissions', submissions.length],
      [],
      ['Risk Band', 'Students', '%'],
      ...RISK_ORDER.map((b) => [
        RISK_META[b].label,
        counts[b],
        students.length ? `${((counts[b] / students.length) * 100).toFixed(1)}%` : '0%',
      ]),
    ];
    const rows = [
      ['Student', 'Email', 'Cohort', 'Coordinator', 'Avg Score %', 'Risk', 'Last Submission'],
      ...perfRows.map((r) => [
        `${r.student.first_name} ${r.student.last_name}`.trim(),
        r.student.email,
        r.student.cohort || '—',
        r.student.coordinator
          ? `${r.student.coordinator.first_name} ${r.student.coordinator.last_name}`.trim()
          : '—',
        r.performance.averageMark !== null ? r.performance.averageMark.toFixed(1) : '—',
        RISK_META[r.risk].label,
        r.performance.lastMarkDate ?? '—',
      ]),
    ];
    exportToExcel(
      [
        { name: 'Summary', data: summary },
        { name: 'Students', data: rows },
      ],
      'dashboard-performance',
    );
  };

  const recent = submissions.slice(0, 8);
  const isOrgSide = role !== 'SUPER_ADMIN';

  const studentOverviewExportRows = useMemo(
    () => filteredRows.map((row) => {
      const coord = row.student.coordinator;
      return [
        `${row.student.first_name} ${row.student.last_name}`.trim(),
        row.student.email,
        coord ? `${coord.first_name} ${coord.last_name}`.trim() : '—',
        row.student.cohort || '—',
        row.performance.averageMark !== null ? `${row.performance.averageMark.toFixed(1)}%` : '—',
        RISK_META[row.risk].label,
        formatDate(row.performance.lastMarkDate),
      ];
    }),
    [filteredRows],
  );

  const recentExportRows = useMemo(
    () => recent.map((submission) => {
      const student = submission.student;
      const name = student ? `${student.first_name} ${student.last_name}`.trim() : 'Student';
      return [
        name,
        ...(role === 'SUPER_ADMIN' ? [orgNameById.get(submission.organization_id) ?? '—'] : []),
        student?.cohort || '—',
        submissionSummary(submission.marks_json),
        submission.notes || '—',
        formatWhen(submission.submitted_at),
      ];
    }),
    [recent, role, orgNameById],
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
          <p className="text-gray-600">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {isOrgSide && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Download size={16} /> Export XLSX
            </button>
          )}
          <button
            onClick={() => onNavigate(role === 'SUPER_ADMIN' ? 'organizations' : 'students')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            {role === 'SUPER_ADMIN' ? 'View Organizations' : 'View Students'}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {role === 'SUPER_ADMIN' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Organizations" value={organizations.length} icon={Building2} color="blue" hint="All organizations on the platform." />
            <StatCard
              label="Active Organizations"
              value={organizations.filter((o) => o.is_active).length}
              icon={CheckCircle2}
              color="green"
              hint="Organizations currently enabled for students and staff."
            />
            <StatCard
              label="Students"
              value={organizations.reduce((acc, o) => acc + o.student_count, 0)}
              icon={Users}
              color="purple"
              hint="Total student records across all organizations."
            />
            <StatCard
              label="Coordinators"
              value={organizations.reduce((acc, o) => acc + o.coordinator_count, 0)}
              icon={GraduationCap}
              color="orange"
              hint="Total coordinator accounts across all organizations."
            />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Students" value={students.length} icon={Users} color="blue" hint="Students in your current view." onClick={() => onNavigate('students')} />
            <StatCard
              label="Avg Score"
              value={avg !== null ? `${avg.toFixed(1)}%` : '—'}
              icon={TrendingUp}
              color="green"
              hint="Average subject mark across submissions."
              onClick={() => onNavigate('reports')}
            />
            <StatCard
              label="At Risk + Critical"
              value={counts.AT_RISK + counts.CRITICAL}
              icon={AlertTriangle}
              color="orange"
              hint="Students scoring below the safe performance band."
              onClick={() => onNavigate('reports')}
            />
            <StatCard
              label="Missing Subs"
              value={missingSubmissions}
              icon={AlertTriangle}
              color="red"
              hint="Students with repeated reminders and no new submission."
              onClick={() => onNavigate('reports')}
            />
            <StatCard
              label="Success Rate"
              value={success !== null ? `${success.toFixed(0)}%` : '—'}
              icon={CheckCircle2}
              color="purple"
              hint="Share of scored students at 50% or above."
              onClick={() => onNavigate('reports')}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">
                Risk Distribution
              </h3>
              <div className="space-y-3">
                {RISK_ORDER.map((band) => {
                  const c = counts[band];
                  const pct = students.length ? (c / students.length) * 100 : 0;
                  const active = riskFilter === band;
                  return (
                    <button
                      key={band}
                      onClick={() => setRiskFilter(active ? 'ALL' : band)}
                      className={`w-full text-left rounded-lg p-1.5 -m-1.5 transition-colors ${active ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-gray-50'}`}
                      title="Click to filter students"
                    >
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-gray-700">{RISK_META[band].label}</span>
                        <span className="text-gray-500">
                          {c} · {pct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full ${RISK_META[band].bar} transition-all`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-gray-400 mt-4">
                Based on average mark: Safe ≥50 · At Risk 40–49 · Critical &lt;40
              </p>
            </div>

            <div className="lg:col-span-2 bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">
                Category Breakdown
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {RISK_ORDER.map((band) => {
                  const active = riskFilter === band;
                  return (
                    <button
                      key={band}
                      onClick={() => setRiskFilter(active ? 'ALL' : band)}
                      className={`rounded-xl p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${RISK_META[band].badge} ${active ? 'ring-2 ring-blue-500' : ''}`}
                    >
                      <p className="text-2xl font-black">{counts[band]}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wide mt-0.5">
                        {RISK_META[band].label}
                      </p>
                      <p className="text-[10px] opacity-70 mt-0.5">{RISK_META[band].description}</p>
                    </button>
                  );
                })}
              </div>
              {cohorts.length > 0 && (
                <div className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">
                    By Cohort
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {cohorts.slice(0, 6).map((c) => (
                      <button
                        key={c.cohort}
                        onClick={() => setCohortFilter(c.cohort)}
                        className="px-3 py-1.5 rounded-full bg-gray-50 border border-gray-100 text-xs font-bold text-gray-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                        title="Filter students by this cohort"
                      >
                        {c.cohort} · {c.students} students
                        {c.avgScore !== null ? ` · ${c.avgScore.toFixed(0)}%` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex-1">
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
                  Students Overview
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {filteredRows.length} of {students.length} students
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ExportMenu
                  title="Students Overview"
                  subtitle="Filtered students in the current dashboard view"
                  fileName="dashboard-students-overview"
                  orgName={organization?.name}
                  orgLogoUrl={organization?.logo_url}
                  headers={['Student', 'Email', 'Coordinator', 'Cohort', 'Avg Score %', 'Risk', 'Last Submission']}
                  rows={studentOverviewExportRows}
                  disabled={filteredRows.length === 0}
                />
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm w-52 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <select
                  value={cohortFilter}
                  onChange={(e) => setCohortFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium"
                >
                  <option value="All Cohorts">All Cohorts</option>
                  {cohortOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value as 'ALL' | RiskBand)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium"
                >
                  <option value="ALL">All Risk Levels</option>
                  {RISK_ORDER.map((b) => (
                    <option key={b} value={b}>
                      {RISK_META[b].label}
                    </option>
                  ))}
                </select>
                {(search || cohortFilter !== 'All Cohorts' || riskFilter !== 'ALL') && (
                  <button
                    onClick={() => {
                      setSearch('');
                      setCohortFilter('All Cohorts');
                      setRiskFilter('ALL');
                    }}
                    className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-gray-800"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <div className="px-6 py-14 text-center text-gray-400 text-sm font-medium">
                {students.length === 0
                  ? 'No students yet.'
                  : 'No students match the current filters.'}
              </div>
            ) : (
              <div className="overflow-hidden">
                <table className="w-full text-xs text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                      <th className="px-6 py-3">Student</th>
                      {role === 'ORG_ADMIN' && <th className="px-6 py-3">Coordinator</th>}
                      <th className="px-6 py-3">Cohort</th>
                      <th className="px-6 py-3">Avg Score</th>
                      <th className="px-6 py-3">Risk Level</th>
                      <th className="px-6 py-3">Last Submission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.map((row) => {
                      const name = `${row.student.first_name} ${row.student.last_name}`.trim();
                      const coord = row.student.coordinator;
                      return (
                        <tr
                          key={row.student.id}
                          onClick={() => setSelectedRow(row)}
                          className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1E71B8&color=fff`}
                                alt={name}
                                className="h-9 w-9 rounded-lg object-cover border border-gray-100"
                              />
                              <div className="leading-tight">
                                <p className="text-sm font-bold text-gray-900">{name}</p>
                                <p className="text-xs text-gray-400">{row.student.email}</p>
                              </div>
                            </div>
                          </td>
                          {role === 'ORG_ADMIN' && (
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {coord ? `${coord.first_name} ${coord.last_name}`.trim() : '—'}
                            </td>
                          )}
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {row.student.cohort || '—'}
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-black text-gray-900">
                              {row.performance.averageMark !== null
                                ? `${row.performance.averageMark.toFixed(1)}%`
                                : '—'}
                            </span>
                            {row.performance.averageMark !== null && (
                              <span className="block text-[10px] font-bold text-gray-400 uppercase">
                                {riskLabel(row.performance.averageMark)}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <RiskBadge band={row.risk} />
                          </td>
                          <td className="px-6 py-4 text-xs font-semibold text-gray-500 whitespace-normal">
                            {formatDate(row.performance.lastMarkDate)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {filteredRows.length > 0 && totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-gray-500">
                  Page {safePage} of {totalPages} · {filteredRows.length} students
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
          </div>
        </>
      )}

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
              Recent Submissions
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Updates live as students submit through their email links
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ExportMenu
              title="Recent Submissions"
              subtitle="Latest student submissions shown on the dashboard"
              fileName="dashboard-recent-submissions"
              orgName={organization?.name}
              orgLogoUrl={organization?.logo_url}
              headers={['Student', ...(role === 'SUPER_ADMIN' ? ['Organization'] : []), 'Cohort', 'Update', 'Notes', 'Submitted']}
              rows={recentExportRows}
              disabled={recent.length === 0}
            />
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
              Live
            </span>
          </div>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-14 text-center text-gray-400 text-sm font-medium">
            No submissions yet. Shared links will report here in realtime.
          </div>
        ) : (
          <div className="overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100">
                  <th className="px-6 py-3">Student</th>
                  {role === 'SUPER_ADMIN' && <th className="px-6 py-3">Organization</th>}
                  <th className="px-6 py-3">Cohort</th>
                  <th className="px-6 py-3">Update</th>
                  <th className="px-6 py-3">Notes</th>
                  <th className="px-6 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((submission) => {
                  const student = submission.student;
                  const name = student
                    ? `${student.first_name} ${student.last_name}`.trim()
                    : 'Student';
                  return (
                    <tr
                      key={submission.id}
                      onClick={() => onNavigate('reports')}
                      className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1E71B8&color=fff`}
                            alt={name}
                            className="h-9 w-9 rounded-lg object-cover border border-gray-100"
                          />
                          <div className="leading-tight">
                            <p className="text-sm font-bold text-gray-900">{name}</p>
                            <p className="text-xs text-gray-400">{student?.email ?? ''}</p>
                          </div>
                        </div>
                      </td>
                      {role === 'SUPER_ADMIN' && (
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {orgNameById.get(submission.organization_id) ?? '—'}
                        </td>
                      )}
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {student?.cohort || '—'}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-700">
                        {submissionSummary(submission.marks_json)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-[320px]" title={submission.notes ?? ''}>
                        <span className="line-clamp-2">{submission.notes || '—'}</span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-gray-500 whitespace-normal">
                        {formatWhen(submission.submitted_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isOrgSide && students.length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 text-sm text-blue-800">
          <p className="font-bold mb-1">No students yet</p>
          <p className="text-blue-700 mb-3">
            {role === 'ORG_ADMIN'
              ? 'Add students individually or import a CSV from the Students page to start collecting updates.'
              : 'Once your organization admin assigns students to you, they will appear here.'}
          </p>
          {role === 'ORG_ADMIN' && (
            <button
              onClick={() => onNavigate('students')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700"
            >
              Go to Students <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {isOrgSide && scoredCount === 0 && students.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-xs text-amber-800 font-medium">
          No marks submitted yet — risk scores and averages appear once students submit updates.
        </div>
      )}

      {selectedRow && (
        <StudentDetailModal
          student={selectedRow.student}
          performance={selectedRow.performance}
          submissions={submissions.filter((s) => s.student_id === selectedRow.student.id)}
          orgName={organization?.name}
          orgLogoUrl={organization?.logo_url}
          onClose={() => setSelectedRow(null)}
        />
      )}
    </div>
  );
};
