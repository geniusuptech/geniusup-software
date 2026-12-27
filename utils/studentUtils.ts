import type { RiskLevel, StudentRecord } from '../types';

export const getRiskLevel = (gpa: number): RiskLevel => {
  if (gpa <= 39) {
    return 'Critical';
  } else if (gpa <= 49) {
    return 'At Risk';
  } else {
    return 'Safe';
  }
};

type ReminderStudent = Pick<StudentRecord, 'last_reminder_sent_at' | 'pending_reminder_count'>;

export function pendingReminderCount(student: ReminderStudent): number {
  return Math.max(0, student.pending_reminder_count ?? 0);
}

export function hasPendingReminderSubmission(
  student: ReminderStudent,
  latestSubmissionAt?: string | null,
): boolean {
  const count = pendingReminderCount(student);
  if (count === 0) return false;

  const lastReminderAt = student.last_reminder_sent_at
    ? new Date(student.last_reminder_sent_at).getTime()
    : Number.NaN;
  const submittedAt = latestSubmissionAt ? new Date(latestSubmissionAt).getTime() : Number.NaN;

  if (Number.isNaN(lastReminderAt)) return true;
  if (Number.isNaN(submittedAt)) return true;
  return submittedAt < lastReminderAt;
}
