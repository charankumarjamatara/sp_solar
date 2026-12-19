import { TicketStatus } from './ticket';

/**
 * Technician Types
 */

export type TechnicianAvailabilityStatus =
  | 'AVAILABLE'
  | 'ON_SITE'
  | 'BUSY'
  | 'OFF_DUTY';

export interface Technician {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string;
  avatarUrl?: string;
  rating?: number;
  specialization?: string;
  assignedAt?: string;
}

export interface TechnicianProfile extends Technician {
  availability: TechnicianAvailabilityStatus;
  serviceZone: string;
  maxCapacity: number;
  completedJobsCount: number;
  avgResolutionHours: number;
  joinedAt: string;
}

export interface TechnicianActivityItem {
  id: string;
  ticketId: string;
  ticketNumber: string;
  title: string;
  message: string;
  status: TicketStatus;
  timestamp: string;
}

export interface TechnicianDashboardSummary {
  technician: TechnicianProfile;
  totalAssigned: number;
  newAssignments: number;
  inProgressCount: number;
  awaitingReviewCount: number;
  completedCount: number;
  recentActivity: TechnicianActivityItem[];
}

export type TechnicianReportStatus = 'COMPLETED' | 'IN_PROGRESS' | 'FOLLOW_UP_REQUIRED';

export interface DailyReportAttachment {
  id: string;
  uri: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
  caption?: string;
  addedAt: string;
}

export interface TechnicianDailyReport {
  id: string;
  technicianId: string;
  technicianName: string;
  date: string;
  ticketIds: string[];
  ticketNumbers: string[];
  workCompleted: string;
  pendingWork?: string;
  problemsEncountered?: string;
  additionalNotes?: string;
  totalJobsCompleted: number;
  hoursSpent?: number;
  status: TechnicianReportStatus;
  attachments?: DailyReportAttachment[];
  submittedAt: string;
}

export interface SubmitTechnicianDailyReportPayload {
  date: string;
  ticketIds: string[];
  ticketNumbers: string[];
  workCompleted: string;
  pendingWork?: string;
  problemsEncountered?: string;
  additionalNotes?: string;
  totalJobsCompleted: number;
  hoursSpent?: number;
  status?: TechnicianReportStatus;
  attachments?: DailyReportAttachment[];
}

export interface StagedRepairPhoto {
  id: string;
  uri: string;
  stage: 'BEFORE_REPAIR' | 'AFTER_REPAIR';
  caption?: string;
}

export interface SubmitForAdminReviewPayload {
  ticketId: string;
  repairNotes: string;
  rootCause?: string;
  partsReplaced?: string[];
  beforePhotos: StagedRepairPhoto[];
  afterPhotos: StagedRepairPhoto[];
}
