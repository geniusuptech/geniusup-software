import React from 'react';

// Common Types

export type Status = 'Open' | 'Available' | 'Busy' | 'Offline' | 'Pending' | 'In Progress' | 'Completed' | 'Urgent' | 'Resolved' | 'Closed' | 'Cancelled';
export type RiskLevel = 'Safe' | 'At Risk' | 'Critical';

export interface GeniusNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  type: 'request' | 'message' | 'system' | 'assignment' | 'status';
  link?: string;
  targetRole: 'coordinator' | 'partner' | 'student';
  userId?: string;
  targetUserId?: string; // For specific user targeting
}

export interface Attachment {
  url: string;        // Base64 string for this simple implementation
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface Message {
  id: number;
  sender: 'student' | 'partner' | 'coordinator';
  text?: string;
  time: string;
  studentId?: string;
  partnerId?: string;
  coordinatorId?: string;
  isRead?: boolean;
  attachment?: Attachment;
}

// Domain: Support Logs (For Partner Dashboard reporting)
// Domain: Support Logs (Consolidated Version)
// SupportLog definition moved to bottom of file

export interface AggregatedStudentLog {
  studentId: string;
  studentName: string;
  totalUnits: number; // Changed from totalHours
  unitType: 'Hours' | 'Sessions' | 'Students' | 'N/A'; // New property
  totalCost: number;
  paymentStatus: 'Paid' | 'Payment Pending';
  logs: SupportLog[]; // Keep individual logs for detailed view/PDF
}

export interface Metric {
  label: string;
  value: string | number;
  change?: string;
  trend?: string | number;
  trendLabel?: string;
  icon: any;
  color?: string;
  animate?: boolean; // Added animate property
}
export interface StatMetric {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: string;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

// Domain: Tutors & Partners
export interface Partner {
  id: string;
  name: string;
  type: 'Individual' | 'Organization'; // New field
  role: 'Academic Tutor' | 'Wellness Provider' | 'Tutoring Agency' | 'Wellness Center';
  image: string;
  status: Status;
  specialization: string;
  rating: number;
  ratingCount: number;
  activeClients: number; // or students
  sessionsOrReturns: string; // "Sessions Today" or "Returns"
  nextAvailable?: string;
  successRate?: string;
  defaultRate: number; // New field for the default rate
}

// New interface for partner's rate settings
export interface PartnerRateSettings {
  partnerId: string;
  rateType: 'Per Hour' | 'Per Session' | 'Per Student';
  rate: number;
}

// Domain: Support Requests
export interface SupportRequest {
  id: string;
  requestId: string;
  user: {
    id?: string; // Added optional ID for linking to student records
    name: string;
    details: string; // e.g. "LLB, 1st Year • Stellenbosch"
    image: string;
    email?: string;
    phone?: string;
  };
  category: 'Academic Support Request' | 'Wellness Support Request' | 'Technical Support Request' | 'Financial Aid Request';
  status: Status;
  description: string;
  submittedDate: string;
  secondaryDate?: string; // Due date, Assigned date, Resolved date
  secondaryLabel?: string; // "Due", "Assigned", "Resolved", "Review by"
  tag: string;
  assignedPartnerId?: string; // Connects to Partner ID
  assignedPartnerName?: string; // For display convenience
}

// Domain: Students

export interface Student {
  id: string;
  name: string;
  email: string;
  avatar: string;
  university: string;
  program: string;
  year: string;
  gpa: number;
  risk: RiskLevel;
  lastActivity: string;
  phone?: string;

  // Optional fields for detailed view
  firstName?: string;
  lastName?: string;
  studentId?: string; // Student Number e.g. ST2026001
  enrollmentDate?: string;
  status?: string;
  totalCredits?: number;
  major?: string;
  minor?: string;
}
// Domain: Universities

export interface University {

  id: string; // e.g. 'UCT', 'UJ', 'Wits', etc.

  name: string; // Full name, e.g. 'University of Cape Town'

  shortName?: string; // Optional short name/acronym

  logoUrl?: string;

  location?: string;

}



// Domain: Programs

export interface Program {

  id: string; // e.g. 'BCom', 'BAcc', 'LLB', 'BSc', etc.

  name: string; // Full name, e.g. 'Bachelor of Commerce'

  faculty?: string;

  durationYears?: number;

  description?: string;

}

// Sync Envelope for inter-tab communication
export interface SyncEnvelope {
  type: string; // e.g., 'UPDATE_LOGS', 'UPDATE_REQUESTS', 'DIRECT_CHAT'
  from: string; // Sender ID (e.g., 'coordinator-001', 'student-s1', 'partner-p1')
  to?: string;   // Recipient ID (optional, for direct messages)
  data: any;    // The actual data being synced (e.g., SupportLog[], Message, etc.)
  senderRole?: 'student' | 'partner' | 'coordinator';
  senderId?: string;
  targetId?: string;
  timestamp?: string;
}

// This defines the possible pages in the Partner Dashboard

export type ViewState = 'dashboard' | 'assignments' | 'log-support' | 'reports' | 'messages' | 'settings';



// This defines the structure for support logs/sessions

export interface SupportLog {
  id: string;
  requestId: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'Pending' | 'Submitted' | 'Paid' | 'Rejected';
  summary?: string;
  outcome?: "Improved" | "Same" | "Declined";
  cost: number;
  rateType: 'Per Hour' | 'Per Session' | 'Per Student';
  category?: string;
  duration?: string;
  notes?: string;
  invoiceId?: string;
  paymentDate?: string;
  partnerId?: string;
  partnerName?: string;
}

// ============================================================================
// Multi-tenant domain (Supabase)
// ============================================================================
export type UserRole = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'COORDINATOR';
export type MembershipStatus = 'ACTIVE' | 'INVITED' | 'DISABLED';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  is_active: boolean;
  monthly_fee_cents?: number;
  per_student_fee_cents?: number;
  auto_reminders_enabled?: boolean;
  auto_reminders_day?: number;
  auto_reminders_last_sent_at?: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  organization_id: string;
  invoice_number: string;
  period_label: string;
  amount_cents: number;
  currency: string;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  issued_at: string;
  due_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  organization_id: string | null;
  role: UserRole;
  first_name: string;
  last_name: string;
  email: string;
  must_change_password: boolean;
  status: MembershipStatus;
  created_at: string;
}

export interface StudentRecord {
  id: string;
  organization_id: string;
  coordinator_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  cohort: string | null;
  submission_token: string;
  token_expires_at: string | null;
  last_reminder_sent_at: string | null;
  pending_reminder_count: number;
  created_at: string;
}

export interface StudentWithCoordinator extends StudentRecord {
  coordinator?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  } | null;
}

export interface StudentSubmission {
  id: string;
  organization_id: string;
  student_id: string;
  submitted_by_token: boolean;
  marks_json: Record<string, unknown>;
  notes: string | null;
  proof: string | null;
  submitted_at: string;
}

export interface SubmissionWithStudent extends StudentSubmission {
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    cohort: string | null;
    coordinator_id: string | null;
  } | null;
}

export interface OrgMatrixRow extends Organization {
  admin_name: string | null;
  admin_email: string | null;
  admin_profiles: Profile[];
  admin_count: number;
  coordinator_count: number;
  student_count: number;
}

export interface CsvImportBatch {
  id: string;
  import_type: 'ORGANIZATIONS' | 'STUDENTS';
  organization_id: string | null;
  uploaded_by: string | null;
  total_rows: number;
  matched_rows: number;
  failed_rows: number;
  created_at: string;
}

export interface OrgOnboardingRow {
  org_name: string;
  org_slug: string;
  logo_url?: string;
  admin_first_name: string;
  admin_last_name: string;
  admin_email: string;
}

export interface OnboardedCredential {
  org_name: string;
  slug: string;
  email: string;
  temp_password: string;
  login_url: string;
}

export interface StudentImportRow {
  first_name: string;
  last_name: string;
  email: string;
  cohort?: string;
  coordinator_first_name?: string;
  coordinator_last_name?: string;
}

export interface StaffMessage {
  id: string;
  organization_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
  edited_at: string | null;
  deleted_at: string | null;
}
