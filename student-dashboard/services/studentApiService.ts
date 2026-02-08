import {
  Student,
  Course,
  Assignment,
  Grade,
  Notification,
  ScheduleEvent,
  StudentDashboardData,
  StudentPageID
} from '../types';
import { MOCK_STUDENTS } from '../../data';

// Mock API service for student dashboard
class StudentApiService {
  // Mock data
  private mockStudent: Student = {
    id: '1',
    email: 'john.doe@university.edu',
    name: 'John Doe', // Added name to match interface
    firstName: 'John',
    lastName: 'Doe',
    studentId: 'ST2026001',
    enrollmentDate: '2023-08-15',
    status: 'active',
    gpa: 3.8,
    totalCredits: 90,
    year: '3rd Year', // Updated to match string type in interface
    program: 'BSc Computer Science', // Added program
    major: 'Computer Science',
    minor: 'Mathematics',
    university: 'University of Tech', // Added university
    avatar: 'https://ui-avatars.com/api/?name=John+Doe', // Added avatar
    risk: 'Safe', // Added risk
    lastActivity: 'Just row' // Added lastActivity
  };

  private mockCourses: Course[] = [
    {
      id: '1',
      code: 'MATH401',
      title: 'Advanced Mathematics',
      description: 'Advanced mathematical concepts and applications',
      instructor: {
        id: '1',
        firstName: 'Dr. Sarah',
        lastName: 'Johnson',
        email: 'sarah.johnson@university.edu',
        title: 'Professor',
        department: 'Mathematics'
      },
      credits: 3,
      semester: 'Spring',
      year: 2026,
      schedule: [{
        day: 'monday',
        startTime: '14:00',
        endTime: '15:30',
        room: 'Math Building 205',
        type: 'lecture'
      }],
      maxStudents: 30,
      enrolledStudents: 25,
      department: 'Mathematics',
      status: 'active',
      progress: 85
    },
    {
      id: '2',
      code: 'PHYS301',
      title: 'Physics Laboratory',
      description: 'Hands-on physics experiments and analysis',
      instructor: {
        id: '2',
        firstName: 'Prof. Maria',
        lastName: 'Martinez',
        email: 'maria.martinez@university.edu',
        title: 'Associate Professor',
        department: 'Physics'
      },
      credits: 4,
      semester: 'Spring',
      year: 2026,
      schedule: [{
        day: 'wednesday',
        startTime: '10:00',
        endTime: '13:00',
        room: 'Physics Lab 101',
        type: 'lab'
      }],
      maxStudents: 20,
      enrolledStudents: 18,
      department: 'Physics',
      status: 'active',
      progress: 72
    }
  ];

  private mockAssignments: Assignment[] = [
    {
      id: '1',
      courseId: '1',
      title: 'Calculus Problem Set 5',
      description: 'Advanced integration and differentiation problems',
      type: 'homework',
      assignedDate: '2026-01-10',
      dueDate: '2026-01-18',
      maxPoints: 100,
      status: 'assigned'
    },
    {
      id: '2',
      courseId: '2',
      title: 'Lab Report: Motion Analysis',
      description: 'Analyze projectile motion experimental data',
      type: 'lab',
      assignedDate: '2026-01-12',
      dueDate: '2026-01-20',
      maxPoints: 75,
      status: 'assigned'
    }
  ];

  private mockNotifications: Notification[] = [
    {
      id: '1',
      studentId: '1',
      type: 'assignment',
      title: 'Assignment Due Soon',
      message: 'Calculus Problem Set 5 is due in 3 days',
      createdDate: '2026-01-15',
      priority: 'medium'
    },
    {
      id: '2',
      studentId: '1',
      type: 'grade',
      title: 'New Grade Posted',
      message: 'Your grade for Physics Quiz 2 has been posted',
      createdDate: '2026-01-14',
      priority: 'low'
    }
  ];

  // Simulate API delay
  private delay(ms: number = 1000): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Authentication
  async login(email: string, password: string): Promise<{ success: boolean; student?: Student; error?: string }> {
    await this.delay(500);

    // Check against MOCK_STUDENTS
    // In a real app, hash and check password. Here we just check the default password.
    if (password === 'Student-123') {
      // Find student case-insensitive
      const foundStudent = MOCK_STUDENTS.find(s => s.email.toLowerCase() === email.toLowerCase());

      if (foundStudent) {
        return {
          success: true,
          student: foundStudent
        };
      }

      // Fallback for testing if email doesn't match specific mocks but password is correct
      // (Optional: retain the old default behavior or remove it. Better to be strict to fix the ID issue.)
      // Let's return the mockStudent as a fallback but ONLY if we can't find one, 
      // BUT we must be careful. If I log in as "Lerato", I EXPECT to be Lerato.
      // So better to fail if not found, or default to Lerato for specific test emails if needed.
      // Given the user request, let's try to map the specific known emails.

      return {
        success: false,
        error: 'Student email not found.'
      };
    }

    return {
      success: false,
      error: 'Invalid credentials'
    };
  }

  async logout(): Promise<void> {
    await this.delay(300);
    // Clear any stored session data
  }

  // Dashboard data
  async getDashboardData(): Promise<StudentDashboardData> {
    await this.delay(800);

    return {
      student: this.mockStudent,
      currentCourses: this.mockCourses,
      upcomingAssignments: this.mockAssignments.filter(a => a.status === 'assigned'),
      recentGrades: [],
      notifications: this.mockNotifications.filter(n => !n.readDate),
      todaySchedule: [],
      stats: {
        gpa: this.mockStudent.gpa,
        completedCredits: this.mockStudent.totalCredits,
        assignmentsDue: this.mockAssignments.filter(a => a.status === 'assigned').length,
        studyHours: 24
      }
    };
  }

  // Courses
  async getCourses(): Promise<Course[]> {
    await this.delay(600);
    return [...this.mockCourses];
  }

  async getCourse(courseId: string): Promise<Course | null> {
    await this.delay(400);
    return this.mockCourses.find(course => course.id === courseId) || null;
  }

  // Assignments
  async getAssignments(): Promise<Assignment[]> {
    await this.delay(500);
    return [...this.mockAssignments];
  }

  async getAssignmentsByCourse(courseId: string): Promise<Assignment[]> {
    await this.delay(400);
    return this.mockAssignments.filter(assignment => assignment.courseId === courseId);
  }

  async submitAssignment(assignmentId: string, files: File[]): Promise<{ success: boolean; error?: string }> {
    await this.delay(1500);

    // Simulate file upload and submission
    const assignment = this.mockAssignments.find(a => a.id === assignmentId);
    if (!assignment) {
      return { success: false, error: 'Assignment not found' };
    }

    assignment.status = 'submitted';
    assignment.submittedDate = new Date().toISOString();

    return { success: true };
  }

  // Grades
  async getGrades(): Promise<Grade[]> {
    await this.delay(600);
    return []; // Mock empty grades for now
  }

  async getGradesByCourse(courseId: string): Promise<Grade[]> {
    await this.delay(400);
    return []; // Mock empty grades for now
  }

  // Notifications
  async getNotifications(): Promise<Notification[]> {
    await this.delay(400);
    return [...this.mockNotifications];
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await this.delay(200);
    const notification = this.mockNotifications.find(n => n.id === notificationId);
    if (notification) {
      notification.readDate = new Date().toISOString();
    }
  }

  async markAllNotificationsAsRead(): Promise<void> {
    await this.delay(300);
    this.mockNotifications.forEach(notification => {
      if (!notification.readDate) {
        notification.readDate = new Date().toISOString();
      }
    });
  }

  // Schedule
  async getSchedule(): Promise<ScheduleEvent[]> {
    await this.delay(500);
    // Generate schedule from courses
    const scheduleEvents: ScheduleEvent[] = [];

    this.mockCourses.forEach(course => {
      course.schedule.forEach(schedule => {
        scheduleEvents.push({
          id: `${course.id}-${schedule.day}`,
          title: `${course.code}: ${course.title}`,
          type: 'class',
          startDate: '2026-01-15', // Current semester start
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          location: schedule.room,
          courseId: course.id,
          recurring: {
            frequency: 'weekly',
            endDate: '2026-05-15' // Semester end
          }
        });
      });
    });

    return scheduleEvents;
  }

  // Student profile
  async updateProfile(updates: Partial<Student>): Promise<{ success: boolean; student?: Student; error?: string }> {
    await this.delay(800);

    try {
      Object.assign(this.mockStudent, updates);
      return {
        success: true,
        student: { ...this.mockStudent }
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to update profile'
      };
    }
  }
}

// Export singleton instance
export const studentApi = new StudentApiService();