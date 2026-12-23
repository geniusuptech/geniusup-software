import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  FileBarChart,
  ArrowRight,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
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

export const DashboardPage: React.FC<{ onNavigate: (page: PageID) => void }> = ({
  onNavigate,
}) => {
  const { profile } = useAuth();
  const role = profile?.role ?? 'COORDINATOR';

  const [students, setStudents] = useState<StudentWithCoordinator[]>(getGlobalStudents());
  const [submissions, setSubmissions] = useState<SubmissionWithStudent[]>(getGlobalSubmissions());
  const [organizations, setOrganizations] = useState<OrgMatrixRow[]>(getGlobalOrganizations());
  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());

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

  const orgNameById = useMemo(() => {
    const map = new Map<string, string>();
    organizations.forEach((o) => map.set(o.id, o.name));
    return map;
  }, [organizations]);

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

  const recent = submissions.slice(0, 8);
  const hasSubmitButton = role !== 'SUPER_ADMIN';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
          <p className="text-gray-600">{subtitle}</p>
        </div>
        <button
          onClick={() => onNavigate(role === 'SUPER_ADMIN' ? 'organizations' : 'students')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
        >
          {role === 'SUPER_ADMIN' ? 'View Organizations' : 'View Students'}
          <ArrowRight size={16} />
        </button>
      </div>

      {role === 'SUPER_ADMIN' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Organizations" value={organizations.length} icon={Building2} color="blue" />
          <StatCard
            label="Active Organizations"
            value={organizations.filter((o) => o.is_active).length}
            icon={CheckCircle2}
            color="green"
          />
          <StatCard
            label="Students"
            value={organizations.reduce((acc, o) => acc + o.student_count, 0)}
            icon={Users}
            color="purple"
          />
          <StatCard
            label="Coordinators"
            value={organizations.reduce((acc, o) => acc + o.coordinator_count, 0)}
            icon={GraduationCap}
            color="orange"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Students" value={students.length} icon={Users} color="blue" />
          {role === 'ORG_ADMIN' ? (
            <StatCard
              label="Coordinators"
              value={coordinators.filter((c) => c.status === 'ACTIVE').length}
              icon={GraduationCap}
              color="purple"
            />
          ) : (
            <StatCard
              label="Updates Received"
              value={submissions.length}
              icon={FileBarChart}
              color="purple"
            />
          )}
          <StatCard
            label="Students Submitted"
            value={students.filter((s) => submittedStudentIds.has(s.id)).length}
            icon={CheckCircle2}
            color="green"
          />
          <StatCard label="Awaiting Update" value={pendingStudents} icon={Clock} color="orange" />
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
              Recent Submissions
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Updates live as students submit through their email links
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            Live
          </span>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-14 text-center text-gray-400 text-sm font-medium">
            No submissions yet. Shared links will report here in realtime.
          </div>
        ) : (
          <div className="overflow-x-auto">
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
                    <tr key={submission.id} className="border-b border-gray-50 last:border-0">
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
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-[220px] truncate">
                        {submission.notes || '—'}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-gray-500 whitespace-nowrap">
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

      {hasSubmitButton && students.length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 text-sm text-blue-800">
          <p className="font-bold mb-1">No students yet</p>
          <p className="text-blue-700">
            {role === 'ORG_ADMIN'
              ? 'Add students individually or import a CSV from the Students page to start collecting updates.'
              : 'Once your organization admin assigns students to you, they will appear here.'}
          </p>
        </div>
      )}
    </div>
  );
};
