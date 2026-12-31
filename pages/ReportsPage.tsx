import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  TrendingUp,
  CheckCircle2,
  FileBarChart,
  Download,
  AlertTriangle,
  ChevronRight,
  Activity,
  Clock,
  HeartPulse,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { StatCard } from '../components/common/StatCard';
import { StudentDetailModal } from '../components/common/StudentDetailModal';
import { ExportMenu } from '../components/common/ExportMenu';
import { useAuth } from '../services/authService';
import {
  getGlobalCoordinators,
  getGlobalStudents,
  getGlobalSubmissions,
  subscribeToCoordinators,
  subscribeToStudents,
  subscribeToSubmissions,
} from '../utils/globalState';
import {
  buildPerfRows,
  cohortBreakdown,
  riskCounts,
  averageScore,
  successRate,
  weeklyTrend,
  subjectBreakdown,
  wellnessAverage,
  pendingCount,
  RISK_META,
  RISK_ORDER,
  riskLabel,
  type RiskBand,
} from '../utils/analytics';
import { exportToExcel } from '../utils/exportUtils';
import type { Profile, StudentWithCoordinator, SubmissionWithStudent } from '../types';

const cohortKey = (student: StudentWithCoordinator) => student.cohort?.trim() || 'Unassigned';

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const RiskPill: React.FC<{ band: RiskBand }> = ({ band }) => (
  <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${RISK_META[band].badge}`}>
    {RISK_META[band].label}
  </span>
);

export const ReportsPage: React.FC = () => {
  const { profile, organization } = useAuth();
  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());
  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());
  const [selectedCohort, setSelectedCohort] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskBand>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => subscribeToStudents(setStudents), []);
  useEffect(() => subscribeToSubmissions(setSubmissions), []);
  useEffect(() => subscribeToCoordinators(setCoordinators), []);

  const perfRows = useMemo(() => buildPerfRows(students, submissions), [students, submissions]);
  const cohorts = useMemo(() => cohortBreakdown(perfRows), [perfRows]);

  const selectedRows = useMemo(() => {
    const cohortRows =
      selectedCohort === 'ALL'
        ? perfRows
        : perfRows.filter((r) => cohortKey(r.student) === selectedCohort);
    return riskFilter === 'ALL' ? cohortRows : cohortRows.filter((r) => r.risk === riskFilter);
  }, [perfRows, selectedCohort, riskFilter]);

  useEffect(() => setPage(1), [selectedCohort, riskFilter]);
  const totalPages = Math.max(1, Math.ceil(selectedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => selectedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [selectedRows, safePage],
  );

  const scopedStudentIds = useMemo(
    () => new Set(selectedRows.map((r) => r.student.id)),
    [selectedRows],
  );
  const scopedSubmissions = useMemo(
    () => submissions.filter((s) => scopedStudentIds.has(s.student_id)),
    [submissions, scopedStudentIds],
  );

  const counts = useMemo(() => riskCounts(selectedRows), [selectedRows]);
  const avg = useMemo(() => averageScore(selectedRows), [selectedRows]);
  const success = useMemo(() => successRate(selectedRows), [selectedRows]);
  const trend = useMemo(() => weeklyTrend(scopedSubmissions, 8), [scopedSubmissions]);
  const maxTrend = Math.max(...trend.map((t) => t.avg), 1);

  const coordinatorNameById = useMemo(() => {
    const map = new Map<string, string>();
    coordinators.forEach((c) => map.set(c.id, `${c.first_name} ${c.last_name}`.trim()));
    return map;
  }, [coordinators]);

  const detail = useMemo(
    () => ({
      students: selectedRows.length,
      pending: pendingCount(selectedRows),
      submitted: selectedRows.length - pendingCount(selectedRows),
      avgScore: averageScore(selectedRows),
      successRate: successRate(selectedRows),
      wellness: wellnessAverage(selectedRows),
      risks: riskCounts(selectedRows),
      subjects: subjectBreakdown(selectedRows),
    }),
    [selectedRows],
  );

  const selectedStudentRow = useMemo(
    () => perfRows.find((r) => r.student.id === selectedStudentId) ?? null,
    [perfRows, selectedStudentId],
  );

  const selectedStudentSubs = useMemo(
    () =>
      selectedStudentId
        ? submissions.filter((s) => s.student_id === selectedStudentId)
        : [],
    [submissions, selectedStudentId],
  );

  const cohortChartData = useMemo(
    () =>
      cohorts.map((c) => ({
        name: c.cohort.length > 18 ? `${c.cohort.slice(0, 18)}…` : c.cohort,
        fullName: c.cohort,
        avg: c.avgScore ?? 0,
        students: c.students,
        success: c.successRate ?? 0,
        attention: c.atRisk + c.critical,
      })),
    [cohorts],
  );

  const riskChartData = useMemo(
    () =>
      RISK_ORDER.map((band) => ({
        name: RISK_META[band].label,
        value: counts[band],
        band,
      })),
    [counts],
  );

  const bestCohort = useMemo(() => {
    const scored = cohorts.filter((c) => c.avgScore !== null);
    if (!scored.length) return null;
    return scored.reduce((a, b) => ((a.avgScore ?? -1) >= (b.avgScore ?? -1) ? a : b));
  }, [cohorts]);

  const overviewPending = useMemo(() => pendingCount(perfRows), [perfRows]);
  const overviewWellness = useMemo(() => wellnessAverage(perfRows), [perfRows]);

  const studentTableExportRows = useMemo(
    () => selectedRows.map((row) => {
      const coordinator = row.student.coordinator_id ? coordinatorNameById.get(row.student.coordinator_id) ?? '—' : '—';
      return [
        `${row.student.first_name} ${row.student.last_name}`.trim(),
        row.student.email,
        coordinator,
        cohortKey(row.student),
        row.performance.totalSubmissions,
        row.performance.averageMark !== null ? `${row.performance.averageMark.toFixed(1)}%` : '—',
        row.performance.latestWellnessRating !== null ? `${row.performance.latestWellnessRating}/5` : '—',
        RISK_META[row.risk].label,
        formatDate(row.performance.lastMarkDate),
      ];
    }),
    [selectedRows, coordinatorNameById],
  );

  const subjectExportRows = useMemo(
    () => detail.subjects.map((subject) => [
      subject.subject,
      subject.students,
      subject.avgMark !== null ? `${subject.avgMark.toFixed(1)}%` : '—',
      subject.latestAvg !== null ? `${subject.latestAvg.toFixed(1)}%` : '—',
    ]),
    [detail.subjects],
  );

  const cohortExportRows = useMemo(
    () => cohorts.map((c) => {
      const group = perfRows.filter((r) => cohortKey(r.student) === c.cohort);
      const pending = pendingCount(group);
      return [
        c.cohort,
        c.students,
        c.students - pending,
        pending,
        c.avgScore !== null ? `${c.avgScore.toFixed(1)}%` : '—',
        c.atRisk,
        c.critical,
        c.successRate !== null ? `${c.successRate.toFixed(1)}%` : '—',
        wellnessAverage(group) !== null ? `${wellnessAverage(group)!.toFixed(1)}/5` : '—',
      ];
    }),
    [cohorts, perfRows],
  );

  const trendExportRows = useMemo(
    () => trend.map((t) => [t.label, `${t.avg.toFixed(1)}%`, t.count]),
    [trend],
  );

  const riskExportRows = useMemo(
    () => RISK_ORDER.map((band) => [
      RISK_META[band].label,
      counts[band],
      students.length ? `${((counts[band] / students.length) * 100).toFixed(1)}%` : '—',
    ]),
    [counts, students.length],
  );
  const clearFilters = () => {
    setSelectedCohort('ALL');
    setRiskFilter('ALL');
  };
  const openBestCohort = () => {
    if (!bestCohort) return;
    setSelectedCohort(bestCohort.cohort);
    setRiskFilter('ALL');
  };

  const handleExport = () => {
    const summary = [
      ['GeniusOS Performance Report'],
      ['Generated', new Date().toLocaleString()],
      ['Scope', profile?.role === 'COORDINATOR' ? 'My students' : 'Organization'],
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
    const studentRows = [
      ['Student', 'Email', 'Cohort', 'Coordinator', 'Submissions', 'Avg Score %', 'Wellness', 'Risk', 'Last Submission'],
      ...perfRows.map((r) => [
        `${r.student.first_name} ${r.student.last_name}`.trim(),
        r.student.email,
        cohortKey(r.student),
        r.student.coordinator_id ? coordinatorNameById.get(r.student.coordinator_id) ?? '—' : '—',
        r.performance.totalSubmissions,
        r.performance.averageMark !== null ? r.performance.averageMark.toFixed(1) : '—',
        r.performance.latestWellnessRating !== null ? `${r.performance.latestWellnessRating}/5` : '—',
        RISK_META[r.risk].label,
        r.performance.lastMarkDate ?? '—',
      ]),
    ];
    const cohortRows = [
      ['Cohort', 'Students', 'Submitted', 'Pending', 'Avg Score %', 'At Risk', 'Critical', 'Success Rate %', 'Avg Wellness'],
      ...cohorts.map((c) => {
        const group = perfRows.filter((r) => cohortKey(r.student) === c.cohort);
        return [
          c.cohort,
          c.students,
          group.filter((r) => r.performance.totalSubmissions > 0).length,
          group.filter((r) => r.performance.totalSubmissions === 0).length,
          c.avgScore !== null ? c.avgScore.toFixed(1) : '—',
          c.atRisk,
          c.critical,
          c.successRate !== null ? c.successRate.toFixed(1) : '—',
          wellnessAverage(group) !== null ? wellnessAverage(group)!.toFixed(1) : '—',
        ];
      }),
    ];
    exportToExcel(
      [
        { name: 'Summary', data: summary },
        { name: 'Students', data: studentRows },
        { name: 'Cohorts', data: cohortRows },
      ],
      'performance-report',
    );
  };

  const chartTooltip = {
    contentStyle: { borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 12, fontWeight: 700 },
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-6 pb-24 relative">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Reports &amp; Analytics</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Click any cohort, chart segment, or student to drill into the detail.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Download size={16} /> Export XLSX
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Total Students" value={students.length} icon={Users} color="blue" hint="Students included in this report scope." onClick={clearFilters} />
        <StatCard label="Submissions" value={submissions.length} icon={FileBarChart} color="orange" hint="Total student updates submitted." onClick={clearFilters} />
        <StatCard label="Pending" value={overviewPending} icon={Clock} color="purple" hint="Students with no submission yet." onClick={() => { setSelectedCohort('ALL'); setRiskFilter('NO_DATA'); }} />
        <StatCard
          label="Avg Score"
          value={avg !== null ? `${avg.toFixed(1)}%` : '—'}
          icon={TrendingUp}
          color="green"
          hint="Average mark across selected students."
          onClick={openBestCohort}
        />
        <StatCard
          label="Success Rate"
          value={success !== null ? `${success.toFixed(0)}%` : '—'}
          icon={CheckCircle2}
          color="purple"
          hint="Share of scored students at 50% or above."
          onClick={openBestCohort}
        />
        <StatCard
          label="Wellness"
          value={overviewWellness !== null ? `${overviewWellness.toFixed(1)}/5` : '—'}
          icon={HeartPulse}
          color="blue"
          hint="Average latest wellness rating."
          onClick={clearFilters}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">Cohorts</h3>
              <p className="text-xs text-gray-500 mt-1">Select a cohort to inspect students and subjects.</p>
            </div>
            <ExportMenu
              title="Cohort performance"
              subtitle="Students, submissions, averages, risk and wellness by cohort"
              fileName="reports-cohorts"
              orgName={organization?.name}
              orgLogoUrl={organization?.logo_url}
              headers={['Cohort', 'Students', 'Submitted', 'Pending', 'Avg Score %', 'At Risk', 'Critical', 'Success Rate %', 'Avg Wellness']}
              rows={cohortExportRows}
              disabled={cohorts.length === 0}
            />
          </div>
          <div className="divide-y divide-gray-100 max-h-[520px] overflow-y-auto">
            <button
              onClick={() => setSelectedCohort('ALL')}
              className={`w-full text-left px-5 py-4 transition-colors ${selectedCohort === 'ALL' ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-gray-900">All students</span>
                <ChevronRight size={16} className="text-gray-400" />
              </div>
              <p className="text-xs text-gray-500 mt-1">{students.length} students · {submissions.length} submissions</p>
            </button>
            {cohorts.map((c) => {
              const active = selectedCohort === c.cohort;
              return (
                <button
                  key={c.cohort}
                  onClick={() => setSelectedCohort(c.cohort)}
                  className={`w-full text-left px-5 py-4 transition-colors ${active ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-black text-gray-900 truncate">{c.cohort}</span>
                    <ChevronRight size={16} className={active ? 'text-blue-600' : 'text-gray-300'} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>{c.students} students</span>
                    <span>avg {c.avgScore !== null ? `${c.avgScore.toFixed(0)}%` : '—'}</span>
                    <span>success {c.successRate !== null ? `${c.successRate.toFixed(0)}%` : '—'}</span>
                    {(c.atRisk + c.critical) > 0 && (
                      <span className="text-amber-600 font-bold">{c.atRisk + c.critical} need attention</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-gray-100 bg-white shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">Score trend — last 8 weeks</h3>
                  <p className="text-xs text-gray-500 mt-1">Average subject mark per week across submissions.</p>
                </div>
                <div className="flex items-center gap-2">
                  <ExportMenu
                    title="Score trend"
                    subtitle="Average subject mark per week across submissions"
                    fileName="reports-score-trend"
                    orgName={organization?.name}
                    orgLogoUrl={organization?.logo_url}
                    headers={['Week', 'Avg Score %', 'Submissions']}
                    rows={trendExportRows}
                    disabled={trend.every((t) => t.count === 0)}
                  />
                  <span className="text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 px-2.5 py-1 rounded-full">Live</span>
                </div>
              </div>
              {trend.every((t) => t.count === 0) ? (
                <div className="h-56 flex items-center justify-center text-sm text-gray-400">Insufficient data for trend</div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ left: -20, right: 10, top: 10 }}>
                      <defs>
                        <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1E71B8" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#1E71B8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <Tooltip {...chartTooltip} formatter={(value: number | undefined) => [`${(value ?? 0).toFixed(1)}%`, 'Avg score']} />
                      <Area type="monotone" dataKey="avg" stroke="#1E71B8" strokeWidth={3} fill="url(#scoreFill)" name="Avg score" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">Risk mix</h3>
                <ExportMenu
                  title="Risk mix"
                  subtitle="Student counts and share by risk band"
                  fileName="reports-risk-mix"
                  orgName={organization?.name}
                  orgLogoUrl={organization?.logo_url}
                  headers={['Risk', 'Students', 'Share']}
                  rows={riskExportRows}
                  disabled={students.length === 0}
                />
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      onClick={(data) => {
                        const band = (data as { band?: RiskBand }).band;
                        if (band) {
                          setSelectedCohort('ALL');
                          setRiskFilter(band);
                        }
                      }}
                    >
                      {riskChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.band === 'SAFE' ? '#22C55E' : entry.band === 'AT_RISK' ? '#F59E0B' : entry.band === 'CRITICAL' ? '#EF4444' : '#CBD5E1'} />
                      ))}
                    </Pie>
                    <Tooltip {...chartTooltip} />
                    <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">Cohort comparison</h3>
                <p className="text-xs text-gray-500 mt-1">Click a bar to open that cohort.</p>
              </div>
              <ExportMenu
                title="Cohort comparison"
                subtitle="Average score and student count by cohort"
                fileName="reports-cohort-comparison"
                orgName={organization?.name}
                orgLogoUrl={organization?.logo_url}
                headers={['Cohort', 'Students', 'Avg Score %', 'Success Rate %']}
                rows={cohortChartData.map((c) => [c.fullName, c.students, `${c.avg.toFixed(1)}%`, `${c.success.toFixed(1)}%`])}
                disabled={cohortChartData.length === 0}
              />
            </div>
            {cohortChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-gray-400">No cohort data yet</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cohortChartData} margin={{ left: -20, right: 10, top: 10 }} onClick={(state: any) => {
                    const payload = state?.activePayload?.[0]?.payload as { fullName?: string } | undefined;
                    if (payload?.fullName) {
                      setSelectedCohort(payload.fullName);
                      setRiskFilter('ALL');
                    }
                  }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={55} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <Tooltip {...chartTooltip} formatter={(value: number | undefined, name: string) => [`${(value ?? 0).toFixed(1)}${name === 'avg' ? '%' : ''}`, name === 'avg' ? 'Avg score' : name === 'success' ? 'Success' : 'Students']} />
                    <Bar dataKey="avg" name="avg" fill="#1E71B8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="success" name="success" fill="#22C55E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-gray-900">
              {selectedCohort === 'ALL' ? 'All students' : selectedCohort}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {detail.students} students · {detail.submitted} submitted · {detail.pending} pending
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ExportMenu
              title={selectedCohort === 'ALL' ? 'All students' : selectedCohort}
              subtitle="Filtered student performance table"
              fileName="reports-students"
              orgName={organization?.name}
              orgLogoUrl={organization?.logo_url}
              headers={['Student', 'Email', 'Coordinator', 'Cohort', 'Submissions', 'Avg Score %', 'Wellness', 'Risk', 'Last Submission']}
              rows={studentTableExportRows}
              disabled={selectedRows.length === 0}
            />
            {(selectedCohort !== 'ALL' || riskFilter !== 'ALL') && (
              <button onClick={clearFilters} className="text-xs font-black text-blue-600 hover:text-blue-700">
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 px-6 py-5 border-b border-gray-100 bg-gray-50/50">
          {[
            { label: 'Avg score', value: detail.avgScore !== null ? `${detail.avgScore.toFixed(1)}%` : '—', onClick: clearFilters },
            { label: 'Success', value: detail.successRate !== null ? `${detail.successRate.toFixed(0)}%` : '—', onClick: clearFilters },
            { label: 'Wellness', value: detail.wellness !== null ? `${detail.wellness.toFixed(1)}/5` : '—', onClick: clearFilters },
            { label: 'At risk', value: detail.risks.AT_RISK, onClick: () => { setSelectedCohort('ALL'); setRiskFilter('AT_RISK'); } },
            { label: 'Critical', value: detail.risks.CRITICAL, onClick: () => { setSelectedCohort('ALL'); setRiskFilter('CRITICAL'); } },
          ].map((item) => (
            <button key={item.label} onClick={item.onClick} className="rounded-xl bg-white border border-gray-100 px-4 py-3 text-left hover:border-blue-300 hover:shadow-sm transition-all">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{item.label}</p>
              <p className="text-lg font-black text-gray-900 mt-1">{item.value}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-0">
          <div className="overflow-hidden">
            <table className="w-full text-xs text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-6 py-3">Student</th>
                  {profile?.role !== 'COORDINATOR' && <th className="px-6 py-3">Coordinator</th>}
                  <th className="px-6 py-3">Cohort</th>
                  <th className="px-6 py-3">Subs</th>
                  <th className="px-6 py-3">Avg</th>
                  <th className="px-6 py-3">Wellness</th>
                  <th className="px-6 py-3">Risk</th>
                  <th className="px-6 py-3">Last submission</th>
                </tr>
              </thead>
              <tbody>
                {selectedRows.length === 0 ? (
                  <tr>
                    <td colSpan={profile?.role === 'COORDINATOR' ? 7 : 8} className="px-6 py-14 text-center text-gray-400 text-sm font-medium">
                      No students in this view yet.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row) => {
                    const name = `${row.student.first_name} ${row.student.last_name}`.trim();
                    const coordinator = row.student.coordinator_id ? coordinatorNameById.get(row.student.coordinator_id) : null;
                    return (
                      <tr
                        key={row.student.id}
                        onClick={() => setSelectedStudentId(row.student.id)}
                        className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1E71B8&color=fff`}
                              alt={name}
                              className="h-9 w-9 rounded-lg object-cover border border-gray-100 shrink-0"
                            />
                            <div className="leading-tight min-w-0">
                              <p className="text-sm font-bold text-gray-900 truncate">{name}</p>
                              <p className="text-xs text-gray-400 truncate">{row.student.email}</p>
                            </div>
                          </div>
                        </td>
                        {profile?.role !== 'COORDINATOR' && (
                          <td className="px-6 py-4 text-sm text-gray-600 whitespace-normal">{coordinator ?? '—'}</td>
                        )}
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-normal">{cohortKey(row.student)}</td>
                        <td className="px-6 py-4 text-sm font-bold text-gray-900">{row.performance.totalSubmissions}</td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-black text-gray-900">
                            {row.performance.averageMark !== null ? `${row.performance.averageMark.toFixed(1)}%` : '—'}
                          </span>
                          {row.performance.averageMark !== null && (
                            <span className="block text-[10px] font-bold text-gray-400 uppercase">{riskLabel(row.performance.averageMark)}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm font-bold text-gray-700 whitespace-normal">
                          {row.performance.latestWellnessRating !== null ? `${row.performance.latestWellnessRating}/5` : '—'}
                        </td>
                        <td className="px-6 py-4"><RiskPill band={row.risk} /></td>
                        <td className="px-6 py-4 text-xs font-semibold text-gray-500 whitespace-normal">{formatDate(row.performance.lastMarkDate)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t lg:border-t-0 lg:border-l border-gray-100 p-5 bg-gray-50/40">
            <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
              <Activity size={14} /> Subject breakdown
            </h4>
            <ExportMenu
              title="Subject breakdown"
              subtitle="Average marks by subject for the current view"
              fileName="reports-subject-breakdown"
              orgName={organization?.name}
              orgLogoUrl={organization?.logo_url}
              headers={['Subject', 'Students', 'Avg Mark %', 'Latest Avg %']}
              rows={subjectExportRows}
              disabled={detail.subjects.length === 0}
            />
            {detail.subjects.length === 0 ? (
              <p className="text-sm text-gray-400">No subject marks in this view yet.</p>
            ) : (
              <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                {detail.subjects.slice(0, 12).map((subject) => {
                  const pct = Math.max(0, Math.min(100, subject.avgMark ?? 0));
                  const color = (subject.avgMark ?? 0) >= 70 ? 'bg-green-500' : (subject.avgMark ?? 0) >= 50 ? 'bg-amber-500' : 'bg-red-500';
                  return (
                    <div key={subject.subject}>
                      <div className="flex items-center justify-between gap-3 text-sm mb-1">
                        <span className="font-bold text-gray-800 truncate">{subject.subject}</span>
                        <span className="text-xs font-black text-gray-500 whitespace-normal">
                          {subject.avgMark !== null ? `${subject.avgMark.toFixed(0)}%` : '—'} · {subject.students} students
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {detail.subjects.length > 12 && (
              <p className="text-[11px] text-gray-400 mt-3">Showing top 12 subjects by average mark.</p>
            )}
          </div>
        </div>
        {selectedRows.length > 0 && totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-gray-500">
              Page {safePage} of {totalPages} · {selectedRows.length} students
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

      {selectedStudentRow && (
        <StudentDetailModal
          student={selectedStudentRow.student}
          performance={selectedStudentRow.performance}
          submissions={selectedStudentSubs}
          coordinatorName={selectedStudentRow.student.coordinator_id ? coordinatorNameById.get(selectedStudentRow.student.coordinator_id) ?? '' : ''}
          orgName={organization?.name}
          orgLogoUrl={organization?.logo_url}
          onClose={() => setSelectedStudentId(null)}
        />
      )}

      {(counts.AT_RISK + counts.CRITICAL) > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 text-amber-800 text-xs font-medium px-4 py-3 rounded-xl">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          {counts.AT_RISK + counts.CRITICAL} student{counts.AT_RISK + counts.CRITICAL === 1 ? '' : 's'} are at risk or critical — click their row for the deep dive.
        </div>
      )}
    </div>
  );
};
