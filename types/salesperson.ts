import { CustomerLead, LeadSource, LeadStatus, PropertyType, Salesperson } from './admin';

/**
 * Salesperson Panel Types (Phase 3)
 * Extends shared Lead & Salesperson models without duplicating lead records.
 */

export type SalespersonAccountStatus = 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';

export interface SalespersonProfile extends Salesperson {
  accountStatus: SalespersonAccountStatus;
}

export interface SalespersonActivityItem {
  id: string;
  leadId: string;
  leadNumber: string;
  title: string;
  subtitle: string;
  status: LeadStatus;
  timestamp: string;
  hasUnreadAdminFeedback?: boolean;
}

export interface SalespersonDashboardSummary {
  salesperson: SalespersonProfile;
  totalLeads: number;
  newLeadsCount: number;
  followUpLeadsCount: number;
  qualifiedLeadsCount: number;
  convertedLeadsCount: number;
  lostOrRejectedCount: number;
  unreadFeedbackCount: number;
  recentActivity: SalespersonActivityItem[];
}

export interface CreateLeadPayload {
  customerName: string;
  phoneNumber: string;
  email?: string;
  address: string;
  city?: string;
  inquiryType: string;
  estimatedCapacityKw?: number;
  propertyType?: PropertyType;
  requirements: string;
  additionalNotes?: string;
  source: LeadSource;
  nextFollowUpDate?: string;
  additionalRemarks?: string;
}

export interface AddLeadFollowUpPayload {
  leadId: string;
  note: string;
  interactionType?: 'CALL' | 'VISIT' | 'EMAIL' | 'MEETING';
  nextFollowUpDate?: string;
}

export interface UpdateLeadDetailsPayload {
  leadId: string;
  customerName?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  inquiryType?: string;
  estimatedCapacityKw?: number;
  propertyType?: PropertyType;
  notes?: string;
  nextFollowUpDate?: string;
  additionalRemarks?: string;
}

export interface SalespersonLeadSummaryResult {
  lead: CustomerLead;
  isDuplicateWarning?: boolean;
}
