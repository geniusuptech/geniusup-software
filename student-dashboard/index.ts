// Student Dashboard Entry Point
export { default as StudentApp } from './StudentApp';

// Components
export { StudentSidebar } from './components/layout/StudentSidebar';
export { StudentHeader } from './components/layout/StudentHeader';
export { CourseCard } from './components/common/CourseCard';
export { AssignmentCard } from './components/common/AssignmentCard';
export { StudentStatCard } from './components/common/StudentStatCard';

// Pages
export { StudentDashboardPage } from './pages/StudentDashboardPage';
export { StudentCoursesPage } from './pages/StudentCoursesPage';
export { StudentLoginPage } from './pages/StudentLoginPage';
export { StudentSettingsPage } from './pages/StudentSettingsPage';
// Services
export { studentApi } from './services/studentApiService';

// Types
export type {
  Student,
  Course,
  Assignment,
  Grade,
  Notification,
  ScheduleEvent,
  StudentDashboardData,
  StudentPageID,
  Instructor,
  Message
} from './types';