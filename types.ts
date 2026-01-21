import React from 'react';

// Common Types

export type Status = 'Open' | 'Available' | 'Busy' | 'Offline' | 'Pending' | 'In Progress' | 'Completed' | 'Urgent' | 'Resolved' | 'Closed';
export type RiskLevel = 'Safe' | 'At Risk' | 'Critical';

// Domain: Support Logs (For Partner Dashboard reporting)
// Domain: Support Logs (Consolidated Version)
export interface SupportLog {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'Completed' | 'Pending' | 'Flagged';
  hours?: number;
  summary?: string;
  outcome?: "Improved" | "Same" | "Declined";
  cost?: number;
  category?: string; 
  duration?: string;
  notes?: string;
}

export interface Metric {
  label: string;
  value: string | number;
  change?: string;
 trend?: string | number;
 trendLabel?: string;
  icon: any; 
  color?: string;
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
}

// Domain: Support Requests
export interface SupportRequest {
  id: string;
  requestId: string;
  user: {
    name: string;
    details: string; // e.g. "LLB, 1st Year • Stellenbosch"
    image: string;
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
  university: string; // University ID or name
  program: string;
  year: string; // e.g. "2nd Year"
  gpa: number; // 0-100
  risk: RiskLevel;
  lastActivity: string; // e.g. "2 hours ago"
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

// This defines the possible pages in the Partner Dashboard
export type ViewState = 'dashboard' | 'assignments' | 'log-support' | 'reports' | 'messages' | 'settings';

// This defines the structure for support logs/sessions
export interface SupportLog {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'Completed' | 'Pending' | 'Flagged';
  hours?: number;
  summary?: string;
  outcome?: "Improved" | "Same" | "Declined";
  cost?: number;
  category?: string; 
  duration?: string;
  notes?: string;
}