// Student-specific data types and interfaces

// Student-specific page types
export type StudentPageID = 'dashboard' | 'courses' | 'assignments' | 'grades' | 'schedule' | 'messages' | 'profile' | 'notifications' | 'settings' | 'support' | 'request-academic' | 'request-wellness' | 'request-technical' | 'request-financial' | 'submit-marks' | 'wellness-survey' | 'login';

export interface Student {
  id: string;
  email: string;
  name: string; // Added to match global data
  firstName?: string; // Made optional
  lastName?: string; // Made optional
  studentId?: string; // Made optional
  avatar?: string;
  phone?: string;
  dateOfBirth?: string;
  enrollmentDate?: string; // Made optional
  status?: string; // Changed to string to match global data
  gpa: number;
  totalCredits?: number; // Made optional
  year: string;
  major?: string; // Made optional
  minor?: string;
  program?: string; // Added to match global data
  university?: string; // Added to match global data
  risk?: string; // Added to match global data
  lastActivity?: string; // Added to match global data
}

export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  instructor: Instructor;
  credits: number;
  semester: string;
  year: number;
  schedule: CourseSchedule[];
  syllabus?: string;
  maxStudents: number;
  enrolledStudents: number;
  department: string;
  prerequisites?: string[];
  status: 'active' | 'completed' | 'dropped';
  grade?: string;
  progress: number;
}

export interface Instructor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  title: string;
  department: string;
  avatar?: string;
  officeHours?: OfficeHours[];
}

export interface CourseSchedule {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  startTime: string; // HH:MM format
  endTime: string;   // HH:MM format
  room: string;
  type: 'lecture' | 'lab' | 'seminar' | 'discussion';
}

export interface OfficeHours {
  day: string;
  startTime: string;
  endTime: string;
  location: string;
  type: 'in-person' | 'virtual' | 'both';
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  type: 'homework' | 'quiz' | 'exam' | 'project' | 'essay' | 'lab';
  assignedDate: string;
  dueDate: string;
  maxPoints: number;
  submittedDate?: string;
  grade?: number;
  feedback?: string;
  status: 'assigned' | 'submitted' | 'graded' | 'overdue' | 'excused';
  attachments?: AssignmentFile[];
  submissions?: AssignmentSubmission[];
}

export interface AssignmentFile {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedDate: string;
  url: string;
}

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  assignmentId: string;
  submittedDate: string;
  files: AssignmentFile[];
  notes?: string;
  late: boolean;
}

export interface Grade {
  id: string;
  studentId: string;
  courseId: string;
  assignmentId: string;
  points: number;
  maxPoints: number;
  percentage: number;
  letterGrade: string;
  gradedDate: string;
  feedback?: string;
  rubric?: GradeRubric[];
}

export interface GradeRubric {
  criterion: string;
  points: number;
  maxPoints: number;
  feedback?: string;
}

export interface Schedule {
  id: string;
  studentId: string;
  events: ScheduleEvent[];
  semester: string;
  year: number;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  type: 'class' | 'assignment' | 'exam' | 'meeting' | 'study' | 'personal';
  startDate: string;
  endDate?: string;
  startTime: string;
  endTime: string;
  location?: string;
  description?: string;
  courseId?: string;
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    endDate?: string;
  };
  reminders?: Reminder[];
}

export interface Reminder {
  id: string;
  time: number; // minutes before event
  method: 'email' | 'push' | 'both';
}

export interface Notification {
  id: string;
  studentId: string;
  type: 'assignment' | 'grade' | 'course' | 'schedule' | 'system' | 'message';
  title: string;
  message: string;
  createdDate: string;
  readDate?: string;
  priority: 'low' | 'medium' | 'high';
  actionUrl?: string;
  data?: any;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  subject: string;
  content: string;
  sentDate: string;
  readDate?: string;
  attachments?: AssignmentFile[];
  threadId?: string;
  replyTo?: string;
}

export interface StudyGroup {
  id: string;
  courseId: string;
  name: string;
  description: string;
  members: Student[];
  createdBy: string;
  createdDate: string;
  meetingSchedule?: ScheduleEvent[];
  maxMembers: number;
}

// API Response types
export interface StudentDashboardData {
  student: Student;
  currentCourses: Course[];
  upcomingAssignments: Assignment[];
  recentGrades: Grade[];
  notifications: Notification[];
  todaySchedule: ScheduleEvent[];
  stats: {
    gpa: number;
    completedCredits: number;
    assignmentsDue: number;
    studyHours: number;
  };
}

// Filter and search types
export interface CourseFilter {
  semester?: string;
  year?: number;
  department?: string;
  instructor?: string;
  status?: Course['status'];
  credits?: number;
}

export interface AssignmentFilter {
  courseId?: string;
  type?: Assignment['type'];
  status?: Assignment['status'];
  dueDateRange?: {
    start: string;
    end: string;
  };
}

export interface GradeFilter {
  courseId?: string;
  semester?: string;
  year?: number;
  letterGrade?: string;
}

// Utility types
export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  field: string;
  direction: SortDirection;
}

export interface PaginationConfig {
  page: number;
  pageSize: number;
  total: number;
}