import { describe, expect, it } from 'vitest';
import {
  buildStudentPerformance,
  selectStudentsForCoordinatorOrAdmin,
} from './globalState';
import type {
  Profile,
  StudentRecord,
  StudentWithCoordinator,
  SubmissionWithStudent,
} from '../types';

function makeProfile(overrides: Partial<Profile>): Profile {
  return {
    id: 'user-1',
    organization_id: 'org-1',
    role: 'ORG_ADMIN',
    first_name: 'Test',
    last_name: 'User',
    email: 'test@example.com',
    must_change_password: false,
    status: 'ACTIVE',
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeStudent(overrides: Partial<StudentRecord>): StudentWithCoordinator {
  return {
    id: 'student-1',
    organization_id: 'org-1',
    coordinator_id: null,
    first_name: 'Thabo',
    last_name: 'Molefe',
    email: 'thabo@example.com',
    cohort: '2026',
    submission_token: 'tok',
    token_expires_at: null,
    last_reminder_sent_at: null,
    pending_reminder_count: 0,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeSubmission(
  studentId: string,
  submittedAt: string,
  marks: Record<string, unknown>,
): SubmissionWithStudent {
  return {
    id: `sub-${studentId}-${submittedAt}`,
    organization_id: 'org-1',
    student_id: studentId,
    submitted_by_token: true,
    marks_json: marks,
    notes: null,
    proof: null,
    submitted_at: submittedAt,
    student: null,
  };
}

describe('selectStudentsForCoordinatorOrAdmin (role gating)', () => {
  const coordA = makeProfile({ id: 'coord-a', role: 'COORDINATOR' });
  const coordB = makeProfile({ id: 'coord-b', role: 'COORDINATOR' });
  const admin = makeProfile({ id: 'admin-1', role: 'ORG_ADMIN', organization_id: 'org-1' });
  const students: StudentWithCoordinator[] = [
    makeStudent({ id: 's1', coordinator_id: 'coord-a' }),
    makeStudent({ id: 's2', coordinator_id: 'coord-b' }),
    makeStudent({ id: 's3', coordinator_id: null, organization_id: 'org-2' }),
  ];
  const coordinators = [coordA, coordB];

  it('scopes a coordinator to only their own students', () => {
    const result = selectStudentsForCoordinatorOrAdmin(students, coordinators, coordA);
    expect(result.map((s) => s.id)).toEqual(['s1']);
  });

  it('scopes an org admin to their organization only', () => {
    const result = selectStudentsForCoordinatorOrAdmin(students, coordinators, admin);
    expect(result.map((s) => s.id).sort()).toEqual(['s1', 's2']);
  });
});

describe('buildStudentPerformance', () => {
  it('returns an empty performance for a student with no submissions', () => {
    const perf = buildStudentPerformance('missing', []);
    expect(perf.totalSubmissions).toBe(0);
    expect(perf.latestSubmission).toBeNull();
    expect(perf.averageMark).toBeNull();
    expect(perf.subjects).toEqual([]);
  });

  it('aggregates subject marks and wellness across submissions', () => {
    const submissions = [
      makeSubmission('s1', '2026-01-10T10:00:00Z', {
        wellness_rating: 4,
        subjects: [
          { subject: 'Maths', mark: 60 },
          { subject: 'English', mark: 70 },
        ],
      }),
      makeSubmission('s1', '2026-02-10T10:00:00Z', {
        wellness_rating: 2,
        subjects: [
          { subject: 'Maths', mark: 85 },
          { subject: 'Science', mark: 50 },
        ],
      }),
      makeSubmission('other', '2026-03-01T10:00:00Z', {
        wellness_rating: 5,
        subjects: [{ subject: 'Maths', mark: 99 }],
      }),
    ];

    const perf = buildStudentPerformance('s1', submissions);

    expect(perf.totalSubmissions).toBe(2);
    expect(perf.latestSubmission?.submitted_at).toBe('2026-02-10T10:00:00Z');
    expect(perf.latestWellnessRating).toBe(2);
    expect(perf.wellnessRating).toBe(2);

    const maths = perf.subjects.find((s) => s.subject === 'Maths');
    expect(maths?.mark).toBe(85);
    expect(maths?.latest).toBe(true);

    const english = perf.subjects.find((s) => s.subject === 'English');
    expect(english?.mark).toBe(70);
    expect(english?.latest).toBe(false);

    expect(perf.averageMark).not.toBeNull();
  });
});
