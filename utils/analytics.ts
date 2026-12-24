import type { StudentWithCoordinator, SubmissionWithStudent } from '../types';
import { buildStudentPerformance, type StudentPerformance } from './globalState';

export type RiskBand = 'SAFE' | 'AT_RISK' | 'CRITICAL' | 'NO_DATA';

export const RISK_META: Record<
  RiskBand,
  { label: string; description: string; bar: string; badge: string }
> = {
  SAFE: {
    label: 'Safe',
    description: 'Healthy progress',
    bar: 'bg-green-500',
    badge: 'bg-green-50 text-green-700',
  },
  AT_RISK: {
    label: 'At Risk',
    description: 'Under observation',
    bar: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700',
  },
  CRITICAL: {
    label: 'Critical',
    description: 'Immediate action',
    bar: 'bg-red-500',
    badge: 'bg-red-50 text-red-700',
  },
  NO_DATA: {
    label: 'No Data',
    description: 'Awaiting first update',
    bar: 'bg-gray-300',
    badge: 'bg-gray-50 text-gray-600',
  },
};

export const RISK_ORDER: RiskBand[] = ['SAFE', 'AT_RISK', 'CRITICAL', 'NO_DATA'];

export function riskBand(avg: number | null): RiskBand {
  if (avg === null || avg === undefined) return 'NO_DATA';
  if (avg >= 70) return 'SAFE';
  if (avg >= 50) return 'AT_RISK';
  return 'CRITICAL';
}

export function riskLabel(avg: number | null): string {
  if (avg === null || avg === undefined) return '—';
  if (avg >= 85) return 'Excellent';
  if (avg >= 70) return 'Good';
  if (avg >= 50) return 'Average';
  return 'Poor';
}

export interface PerfRow {
  student: StudentWithCoordinator;
  performance: StudentPerformance;
  risk: RiskBand;
}

export function buildPerfRows(
  students: StudentWithCoordinator[],
  submissions: SubmissionWithStudent[],
): PerfRow[] {
  return students.map((student) => {
    const performance = buildStudentPerformance(student.id, submissions);
    return { student, performance, risk: riskBand(performance.averageMark) };
  });
}

export function riskCounts(rows: PerfRow[]): Record<RiskBand, number> {
  const counts: Record<RiskBand, number> = { SAFE: 0, AT_RISK: 0, CRITICAL: 0, NO_DATA: 0 };
  rows.forEach((r) => {
    counts[r.risk] += 1;
  });
  return counts;
}

export function averageScore(rows: PerfRow[]): number | null {
  const vals = rows.map((r) => r.performance.averageMark).filter((v): v is number => v !== null);
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function successRate(rows: PerfRow[]): number | null {
  const scored = rows.filter((r) => r.performance.averageMark !== null);
  if (scored.length === 0) return null;
  const passing = scored.filter((r) => (r.performance.averageMark ?? 0) >= 50).length;
  return (passing / scored.length) * 100;
}

export interface CohortStat {
  cohort: string;
  students: number;
  avgScore: number | null;
  atRisk: number;
  critical: number;
  successRate: number | null;
}

export function cohortBreakdown(rows: PerfRow[]): CohortStat[] {
  const map = new Map<string, PerfRow[]>();
  rows.forEach((r) => {
    const key = r.student.cohort?.trim() || 'Unassigned';
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  });
  return Array.from(map.entries())
    .map(([cohort, group]) => ({
      cohort,
      students: group.length,
      avgScore: averageScore(group),
      atRisk: group.filter((r) => r.risk === 'AT_RISK').length,
      critical: group.filter((r) => r.risk === 'CRITICAL').length,
      successRate: successRate(group),
    }))
    .sort((a, b) => b.students - a.students);
}

function submissionAvg(mark: number | null): number | null {
  return mark;
}

export interface TrendPoint {
  label: string;
  avg: number;
  count: number;
}

/** Average subject mark per ISO week over the trailing `weeks` weeks. */
export function weeklyTrend(
  submissions: SubmissionWithStudent[],
  weeks = 8,
): TrendPoint[] {
  const now = new Date();
  const buckets: { start: Date; marks: number[] }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - d.getDay() - i * 7);
    d.setHours(0, 0, 0, 0);
    buckets.push({ start: d, marks: [] });
  }

  submissions.forEach((sub) => {
    const date = new Date(sub.submitted_at);
    if (Number.isNaN(date.getTime())) return;
    const marks = sub.marks_json?.subjects;
    if (!Array.isArray(marks) || marks.length === 0) return;
    const vals = marks
      .map((s) => Number((s as { mark?: unknown }).mark))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (vals.length === 0) return;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const idx = buckets.findIndex((b) => {
      const next = new Date(b.start);
      next.setDate(next.getDate() + 7);
      return date >= b.start && date < next;
    });
    if (idx >= 0) buckets[idx].marks.push(avg);
  });

  return buckets.map((b) => ({
    label: b.start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    avg: b.marks.length ? b.marks.reduce((a, x) => a + x, 0) / b.marks.length : 0,
    count: b.marks.length,
  }));
}
