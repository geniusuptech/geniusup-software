import React, { useEffect, useMemo, useState } from 'react';
import { Users, TrendingUp, CheckCircle2, FileBarChart, Download, AlertTriangle } from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { useAuth } from '../services/authService';
import {
  getGlobalStudents,
  getGlobalSubmissions,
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
  RISK_META,
  RISK_ORDER,
} from '../utils/analytics';
import { exportToExcel } from '../utils/exportUtils';
import type { StudentWithCoordinator, SubmissionWithStudent } from '../types';

export const ReportsPage: React.FC = () => {
  const { profile } = useAuth();
  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());

  useEffect(() => subscribeToStudents(setStudents), []);
  useEffect(() => subscribeToSubmissions(setSubmissions), []);

  const perfRows = useMemo(() => buildPerfRows(students, submissions), [students, submissions]);
  const counts = useMemo(() => riskCounts(perfRows), [perfRows]);
  const cohorts = useMemo(() => cohortBreakdown(perfRows), [perfRows]);
  const avg = useMemo(() => averageScore(perfRows), [perfRows]);
  const success = useMemo(() => successRate(perfRows), [perfRows]);
  const trend = useMemo(() => weeklyTrend(submissions, 8), [submissions]);
  const maxTrend = Math.max(...trend.map((t) => t.avg), 1);

  const handleExport = () => {
    const summary = [
      ['GeniusUp Performance Report'],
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
      ['Student', 'Email', 'Cohort', 'Coordinator', 'Avg Score %', 'Risk', 'Last Activity'],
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
    const cohortRows = [
      ['Cohort', 'Students', 'Avg Score %', 'At Risk', 'Critical', 'Success Rate %'],
      ...cohorts.map((c) => [
        c.cohort,
        c.students,
        c.avgScore !== null ? c.avgScore.toFixed(1) : '—',
        c.atRisk,
        c.critical,
        c.successRate !== null ? c.successRate.toFixed(1) : '—',
      ]),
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

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Reports &amp; Analytics</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Performance snapshot across {profile?.role === 'COORDINATOR' ? 'your students' : 'your organization'}
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Download size={16} /> Export XLSX
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={students.length} icon={Users} color="blue" />
        <StatCard label="Avg Score" value={avg !== null ? `${avg.toFixed(1)}%` : '—'} icon={TrendingUp} color="green" />
        <StatCard label="Success Rate" value={success !== null ? `${success.toFixed(0)}%` : '—'} icon={CheckCircle2} color="purple" />
        <StatCard label="Submissions" value={submissions.length} icon={FileBarChart} color="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">
              Score Trend — Last 8 Weeks
            </h3>
            <span className="text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
              Live
            </span>
          </div>
          {trend.every((t) => t.count === 0) ? (
            <p className="text-sm text-gray-400 py-10 text-center">Insufficient data for trend</p>
          ) : (
            <div className="flex items-end gap-2 h-40">
              {trend.map((t) => (
                <div key={t.label} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold text-gray-500">{t.count ? `${t.avg.toFixed(0)}%` : ''}</span>
                  <div
                    className="w-full rounded-t-md bg-blue-500/80 hover:bg-blue-600 transition-colors"
                    style={{ height: `${Math.max((t.avg / maxTrend) * 120, t.count ? 6 : 2)}px` }}
                    title={`${t.label}: ${t.avg.toFixed(1)}% (${t.count} submissions)`}
                  />
                  <span className="text-[9px] text-gray-400 truncate w-full text-center">{t.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">
            Risk Distribution
          </h3>
          <div className="space-y-3">
            {RISK_ORDER.map((band) => {
              const c = counts[band];
              const pct = students.length ? (c / students.length) * 100 : 0;
              return (
                <div key={band} className="flex items-center gap-3">
                  <span className={`w-20 text-xs font-bold ${RISK_META[band].badge} px-2 py-1 rounded-full text-center`}>
                    {RISK_META[band].label}
                  </span>
                  <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div className={`h-full ${RISK_META[band].bar}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-bold text-gray-600 w-16 text-right">
                    {c} ({pct.toFixed(0)}%)
                  </span>
                </div>
              );
            })}
          </div>
          {(counts.AT_RISK + counts.CRITICAL) > 0 && (
            <div className="mt-4 flex items-start gap-2 bg-amber-50 border border-amber-100 text-amber-800 text-xs font-medium px-3 py-2 rounded-lg">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              {counts.AT_RISK + counts.CRITICAL} student{counts.AT_RISK + counts.CRITICAL === 1 ? '' : 's'} need attention
            </div>
          )}
        </div>
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
            Performance by Cohort
          </h3>
        </div>
        {cohorts.length === 0 ? (
          <div className="px-6 py-14 text-center text-gray-400 text-sm font-medium">No student data yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-6 py-3">Cohort</th>
                  <th className="px-6 py-3">Students</th>
                  <th className="px-6 py-3">Avg Score</th>
                  <th className="px-6 py-3">At Risk</th>
                  <th className="px-6 py-3">Critical</th>
                  <th className="px-6 py-3">Success Rate</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((c) => (
                  <tr key={c.cohort} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">{c.cohort}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{c.students}</td>
                    <td className="px-6 py-4 text-sm font-black text-gray-900">
                      {c.avgScore !== null ? `${c.avgScore.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-amber-600 font-bold">{c.atRisk}</td>
                    <td className="px-6 py-4 text-sm text-red-600 font-bold">{c.critical}</td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">
                      {c.successRate !== null ? `${c.successRate.toFixed(0)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
