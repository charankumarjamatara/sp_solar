import { Customer } from './customer';
import { InstallationStatus, SolarInstallation } from './solar';
import { DailyReportAttachment, Technician } from './technician';
import { Ticket, TicketCategory, TicketStatus } from './ticket';

/**
 * Admin Panel Data Models
 * Isolated TypeScript contracts ready for future backend API integration.
 */

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AdminTicket extends Ticket {
  priority: TicketPriority;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerCity?: string;
  installationName?: string;
  installationCapacityKw?: number;
}

export type TechnicianAvailability = 'AVAILABLE' | 'ON_SITE' | 'BUSY' | 'OFF_DUTY';

export type DailyWorkReportStatus = 'COMPLETED' | 'IN_PROGRESS' | 'FOLLOW_UP_REQUIRED';

export interface DailyWorkReport {
  id: string;
  technicianId: string;
  technicianName?: string;
  date: string;
  ticketId?: string;
  ticketNumber?: string;
  customerName?: string;
  location: string;
  summary: string;
  pendingWork?: string;
  problemsEncountered?: string;
  additionalNotes?: string;
  totalJobsCompleted?: number;
  hoursSpent: number;
  status: DailyWorkReportStatus;
  attachments?: DailyReportAttachment[];
}

export interface AdminTechnician extends Technician {
  availability: TechnicianAvailability;
  activeTicketsCount: number;
  maxCapacity: number;
  completedJobsCount: number;
  serviceZone: string;
  joinedAt: string;
  avgResolutionHours: number;
}

export interface AdminCustomer extends Customer {
  totalTickets: number;
  openTicketsCount: number;
  lastServiceDate?: string;
  systemStatus?: InstallationStatus;
  totalCapacityKw?: number;
  primaryInstallation?: SolarInstallation;
}

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'FOLLOW_UP'
  | 'QUALIFIED'
  | 'SITE_SURVEY'
  | 'QUOTED'
  | 'CONVERTED'
  | 'LOST'
  | 'REJECTED';

export type LeadSource = 'REFERRAL' | 'FIELD_VISIT' | 'WEBSITE_INQUIRY' | 'CAMPAIGN';

export type PropertyType = 'RESIDENTIAL' | 'COMMERCIAL' | 'INDUSTRIAL';

export interface LeadActivity {
  id: string;
  title: string;
  note: string;
  timestamp: string;
  actorName: string;
}

export interface LeadAdminFeedback {
  id: string;
  message: string;
  createdAt: string;
  adminName: string;
  isRead: boolean;
  salespersonReply?: string;
  repliedAt?: string;
}

export interface CustomerLead {
  id: string;
  leadNumber: string;
  customerName: string;
  phoneNumber: string;
  email?: string;
  city: string;
  address: string;
  propertyType: PropertyType;
  inquiryType?: string;
  estimatedCapacityKw: number;
  estimatedValueInr: number;
  status: LeadStatus;
  source: LeadSource;
  salespersonId: string;
  salespersonName: string;
  notes: string;
  additionalRemarks?: string;
  nextFollowUpDate?: string;
  lastFollowUpAt?: string;
  adminFeedback?: LeadAdminFeedback[];
  createdAt: string;
  updatedAt: string;
  activities: LeadActivity[];
}

export interface Salesperson {
  id: string;
  name: string;
  phoneNumber: string;
  email: string;
  territory: string;
  avatarUrl?: string;
  activeLeadsCount: number;
  convertedLeadsCount: number;
  totalLeadsCount: number;
  monthlyRevenueInr: number;
  monthlyTargetInr: number;
  joinedAt: string;
}

export interface AdminActivityItem {
  id: string;
  type: 'TICKET' | 'TECHNICIAN' | 'LEAD';
  title: string;
  subtitle: string;
  timestamp: string;
  targetRoute: string;
}

export interface DailyOperationalSummary {
  dateLabel: string;
  raisedToday: number;
  resolvedToday: number;
  activeSiteVisits: number;
  newLeadsToday: number;
  avgResolutionHours: number;
  slaCompliancePct: number;
}

export interface AdminDashboardSummary {
  totalTickets: number;
  openPendingTickets: number;
  raisedTicketsCount: number;
  assignedTicketsCount: number;
  inProgressTickets: number;
  resolvedTickets: number;
  totalTechnicians: number;
  availableTechnicians: number;
  onSiteTechnicians: number;
  busyOrOffDutyTechnicians: number;
  totalCustomers: number;
  newLeadsCount: number;
  activePipelineLeads: number;
  dailySummary: DailyOperationalSummary;
  recentActivity: AdminActivityItem[];
}

export type ReportPeriod = 'TODAY' | '7D' | '30D';

export interface DailyServiceReportRow {
  dateLabel: string;
  raised: number;
  resolved: number;
  siteVisits: number;
}

export interface TicketStatusMetric {
  status: TicketStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface TicketCategoryMetric {
  category: TicketCategory;
  label: string;
  count: number;
}

export interface TechnicianPerformanceMetric {
  id: string;
  name: string;
  zone: string;
  completed: number;
  active: number;
  rating: number;
  avgHours: number;
}

export interface LeadStatusMetric {
  status: LeadStatus;
  label: string;
  count: number;
}

export interface AdminReportsData {
  period: ReportPeriod;
  periodLabel: string;
  dailyServiceReports: DailyServiceReportRow[];
  ticketStatusBreakdown: TicketStatusMetric[];
  ticketCategoryBreakdown: TicketCategoryMetric[];
  technicianPerformance: TechnicianPerformanceMetric[];
  salesSummary: {
    totalLeads: number;
    convertedLeads: number;
    conversionRatePct: number;
    pipelineValueInr: number;
    convertedValueInr: number;
    byStatus: LeadStatusMetric[];
  };
  operationalStats: {
    totalTicketsHandled: number;
    resolvedTickets: number;
    avgResolutionHours: number;
    firstVisitFixRatePct: number;
    customerSatisfactionAvg: number;
    slaCompliancePct: number;
  };
}
