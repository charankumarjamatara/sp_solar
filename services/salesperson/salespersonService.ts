import { CustomerLead, LeadStatus } from '../../types/admin';
import {
  AddLeadFollowUpPayload,
  CreateLeadPayload,
  SalespersonActivityItem,
  SalespersonDashboardSummary,
  SalespersonProfile,
  UpdateLeadDetailsPayload,
} from '../../types/salesperson';
import { ApiError } from '../../utils/errors';
import { authService } from '../auth/authService';
import { operationsStore } from '../shared/operationsStore';

/**
 * Allowed Salesperson Lead Workflow Transitions:
 * NEW -> CONTACTED -> FOLLOW_UP -> QUALIFIED -> CONVERTED
 * Plus direct CONVERTED, LOST, and REJECTED from any active stage.
 */
export const ALLOWED_LEAD_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: ['CONTACTED', 'CONVERTED', 'LOST', 'REJECTED'],
  CONTACTED: ['FOLLOW_UP', 'CONVERTED', 'LOST', 'REJECTED'],
  FOLLOW_UP: ['QUALIFIED', 'CONVERTED', 'LOST', 'REJECTED'],
  QUALIFIED: ['CONVERTED', 'LOST', 'REJECTED'],
  SITE_SURVEY: ['QUALIFIED', 'QUOTED', 'FOLLOW_UP', 'CONVERTED', 'LOST', 'REJECTED'],
  QUOTED: ['CONVERTED', 'FOLLOW_UP', 'LOST', 'REJECTED'],
  CONVERTED: [],
  LOST: [],
  REJECTED: [],
};

const isValidIsoCalendarDate = (trimmed: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
};

const getLocalTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const normalizePhoneDigits = (phone: string): string =>
  phone.replace(/\D/g, '').slice(-10);

const isValidMobileNumber = (phone: string): boolean => {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
};

/**
 * Salesperson Operations Mock Service
 *
 * Operates directly on the shared in-memory operationsStore.leads array so
 * Admin and Salesperson always read and update the same lead records.
 * Enforces SALESPERSON role and lead ownership at the service layer.
 */
class SalespersonService {
  private async simulateLatency(ms = 200): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async requireAuthenticatedSalesperson(): Promise<SalespersonProfile> {
    const [role, cached] = await Promise.all([
      authService.getStoredRole(),
      authService.getCachedSalespersonUser(),
    ]);

    if (role !== 'SALESPERSON' || !cached) {
      throw new ApiError('Unauthorized: Salesperson session required.', 403);
    }

    const storeSp = operationsStore.salespersons.find((s) => s.id === cached.id);
    if (!storeSp) {
      return cached;
    }

    const spLeads = operationsStore.leads.filter((l) => l.salespersonId === storeSp.id);
    const activeLeadsCount = spLeads.filter(
      (l) => !['CONVERTED', 'LOST', 'REJECTED'].includes(l.status)
    ).length;
    const convertedLeadsCount = spLeads.filter((l) => l.status === 'CONVERTED').length;

    return {
      ...storeSp,
      activeLeadsCount,
      convertedLeadsCount,
      totalLeadsCount: spLeads.length,
      accountStatus: cached.accountStatus || 'ACTIVE',
    };
  }

  private assertLeadOwnership(
    lead: CustomerLead | undefined,
    salespersonId: string
  ): CustomerLead {
    if (!lead) {
      throw new ApiError('Lead not found.', 404);
    }
    if (lead.salespersonId !== salespersonId) {
      throw new ApiError(
        'Access denied: You are only authorized to access your own leads.',
        403
      );
    }
    return lead;
  }

  private cloneLead(lead: CustomerLead): CustomerLead {
    return {
      ...lead,
      activities: [...lead.activities],
      adminFeedback: lead.adminFeedback ? [...lead.adminFeedback] : [],
    };
  }

  getAllowedNextStatuses(currentStatus: LeadStatus): LeadStatus[] {
    return ALLOWED_LEAD_TRANSITIONS[currentStatus] || [];
  }

  async getDashboardSummary(): Promise<SalespersonDashboardSummary> {
    await this.simulateLatency();
    const salesperson = await this.requireAuthenticatedSalesperson();

    const myLeads = operationsStore.leads.filter(
      (l) => l.salespersonId === salesperson.id
    );

    const newLeadsCount = myLeads.filter((l) => l.status === 'NEW').length;
    const followUpLeadsCount = myLeads.filter((l) =>
      ['CONTACTED', 'FOLLOW_UP', 'SITE_SURVEY', 'QUOTED'].includes(l.status)
    ).length;
    const qualifiedLeadsCount = myLeads.filter((l) => l.status === 'QUALIFIED').length;
    const convertedLeadsCount = myLeads.filter((l) => l.status === 'CONVERTED').length;
    const lostOrRejectedCount = myLeads.filter(
      (l) => l.status === 'LOST' || l.status === 'REJECTED'
    ).length;

    const unreadFeedbackCount = myLeads.reduce(
      (count, l) =>
        count + (l.adminFeedback?.filter((f) => !f.isRead).length || 0),
      0
    );

    const recentActivity: SalespersonActivityItem[] = [...myLeads]
      .sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 5)
      .map((l) => {
        const latestAct = l.activities[0];
        const hasUnread = Boolean(l.adminFeedback?.some((f) => !f.isRead));
        return {
          id: `sp_act_${l.id}`,
          leadId: l.id,
          leadNumber: l.leadNumber,
          title: `${l.leadNumber} · ${l.customerName}`,
          subtitle:
            latestAct?.note ||
            `${l.inquiryType || l.propertyType} · ${l.city}`,
          status: l.status,
          timestamp: l.updatedAt,
          hasUnreadAdminFeedback: hasUnread,
        };
      });

    return {
      salesperson,
      totalLeads: myLeads.length,
      newLeadsCount,
      followUpLeadsCount,
      qualifiedLeadsCount,
      convertedLeadsCount,
      lostOrRejectedCount,
      unreadFeedbackCount,
      recentActivity,
    };
  }

  async getMyLeads(filters?: {
    status?: LeadStatus | 'ALL' | 'IN_FOLLOW_UP' | 'CLOSED_OUT';
    search?: string;
  }): Promise<CustomerLead[]> {
    await this.simulateLatency();
    const salesperson = await this.requireAuthenticatedSalesperson();

    let result = operationsStore.leads.filter(
      (l) => l.salespersonId === salesperson.id
    );

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'IN_FOLLOW_UP') {
        result = result.filter((l) =>
          ['CONTACTED', 'FOLLOW_UP', 'SITE_SURVEY', 'QUOTED'].includes(l.status)
        );
      } else if (filters.status === 'CLOSED_OUT') {
        result = result.filter(
          (l) => l.status === 'LOST' || l.status === 'REJECTED'
        );
      } else {
        result = result.filter((l) => l.status === filters.status);
      }
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (l) =>
          l.leadNumber.toLowerCase().includes(q) ||
          l.customerName.toLowerCase().includes(q) ||
          l.phoneNumber.toLowerCase().includes(q) ||
          l.address.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          (l.inquiryType || '').toLowerCase().includes(q)
      );
    }

    return result
      .map((l) => this.cloneLead(l))
      .sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }

  async getLeadById(leadId: string): Promise<CustomerLead> {
    await this.simulateLatency(160);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const found = operationsStore.leads.find(
      (l) => l.id === leadId || l.leadNumber.toLowerCase() === leadId.toLowerCase()
    );
    const lead = this.assertLeadOwnership(found, salesperson.id);
    return this.cloneLead(lead);
  }

  async createLead(payload: CreateLeadPayload): Promise<CustomerLead> {
    await this.simulateLatency(260);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const customerName = payload.customerName.trim();
    const phoneNumber = payload.phoneNumber.trim();
    const address = payload.address.trim();
    const requirements = payload.requirements.trim();

    if (!customerName) {
      throw new ApiError('Customer full name is required.', 400);
    }
    if (!phoneNumber || !isValidMobileNumber(phoneNumber)) {
      throw new ApiError('Please enter a valid 10-digit mobile number.', 400);
    }
    if (!address) {
      throw new ApiError('Location / service address is required.', 400);
    }
    if (!payload.inquiryType.trim()) {
      throw new ApiError('Please select a solar inquiry type.', 400);
    }
    if (!requirements) {
      throw new ApiError("Please describe the customer's solar requirements.", 400);
    }

    // Duplicate prevention: match normalized 10-digit phone among active leads
    const normalizedPhone = normalizePhoneDigits(phoneNumber);
    const duplicate = operationsStore.leads.find(
      (l) =>
        l.salespersonId === salesperson.id &&
        !['LOST', 'REJECTED'].includes(l.status) &&
        normalizePhoneDigits(l.phoneNumber) === normalizedPhone
    );
    if (duplicate) {
      throw new ApiError(
        `An active lead (${duplicate.leadNumber} for ${duplicate.customerName}) already exists for this mobile number.`,
        409
      );
    }

    const now = new Date().toISOString();
    const maxLeadNum = operationsStore.leads.reduce((max, l) => {
      const m = l.leadNumber.match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 409);
    const numericSuffix = maxLeadNum + 1;
    const capacityKw = payload.estimatedCapacityKw && payload.estimatedCapacityKw > 0
      ? payload.estimatedCapacityKw
      : 5.0;
    const estimatedValueInr = Math.round(capacityKw * 55000);
    const city =
      payload.city?.trim() ||
      address.split(',').slice(-1)[0]?.trim() ||
      'Bengaluru';

    const notesCombined = [requirements, payload.additionalNotes?.trim()]
      .filter(Boolean)
      .join(' — ');

    const newLead: CustomerLead = {
      id: `lead_${Date.now()}`,
      leadNumber: `LD-${numericSuffix}`,
      customerName,
      phoneNumber,
      email: payload.email?.trim() || undefined,
      city,
      address,
      propertyType: payload.propertyType || 'RESIDENTIAL',
      inquiryType: payload.inquiryType.trim(),
      estimatedCapacityKw: capacityKw,
      estimatedValueInr,
      status: 'NEW',
      source: payload.source,
      salespersonId: salesperson.id,
      salespersonName: salesperson.name,
      notes: notesCombined,
      additionalRemarks: payload.additionalRemarks?.trim() || undefined,
      nextFollowUpDate: payload.nextFollowUpDate?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      adminFeedback: [],
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: 'Lead Submitted',
          note: `New ${payload.inquiryType.trim()} inquiry submitted (${capacityKw.toFixed(1)} kW).`,
          timestamp: now,
          actorName: salesperson.name,
        },
      ],
    };

    operationsStore.leads = [newLead, ...operationsStore.leads];
    return this.cloneLead(newLead);
  }

  async transitionLeadStatus(
    leadId: string,
    nextStatus: LeadStatus,
    note?: string
  ): Promise<CustomerLead> {
    await this.simulateLatency(220);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const idx = operationsStore.leads.findIndex((l) => l.id === leadId);
    const existing = this.assertLeadOwnership(operationsStore.leads[idx], salesperson.id);

    const allowed = this.getAllowedNextStatuses(existing.status);
    if (!allowed.includes(nextStatus)) {
      throw new ApiError(
        `Invalid workflow transition from ${existing.status.replace(/_/g, ' ')} to ${nextStatus.replace(/_/g, ' ')}.`,
        400
      );
    }

    const now = new Date().toISOString();
    const updated: CustomerLead = {
      ...existing,
      status: nextStatus,
      lastFollowUpAt: now,
      updatedAt: now,
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: `Status: ${nextStatus.replace(/_/g, ' ')}`,
          note:
            note?.trim() ||
            `Lead progressed from ${existing.status.replace(/_/g, ' ')} to ${nextStatus.replace(/_/g, ' ')}.`,
          timestamp: now,
          actorName: salesperson.name,
        },
        ...existing.activities,
      ],
    };

    operationsStore.leads[idx] = updated;
    return this.cloneLead(updated);
  }

  async addFollowUp(payload: AddLeadFollowUpPayload): Promise<CustomerLead> {
    await this.simulateLatency(200);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const note = payload.note.trim();
    if (!note) {
      throw new ApiError('Follow-up note cannot be empty.', 400);
    }

    const rawNextDate = payload.nextFollowUpDate?.trim() || '';
    if (rawNextDate) {
      if (!isValidIsoCalendarDate(rawNextDate)) {
        throw new ApiError('Enter follow-up date in valid YYYY-MM-DD format.', 400);
      }
      if (rawNextDate < getLocalTodayIso()) {
        throw new ApiError('Follow-up date cannot be in the past.', 400);
      }
    }

    const idx = operationsStore.leads.findIndex((l) => l.id === payload.leadId);
    const existing = this.assertLeadOwnership(operationsStore.leads[idx], salesperson.id);

    if (['CONVERTED', 'LOST', 'REJECTED'].includes(existing.status)) {
      throw new ApiError(
        `Follow-ups cannot be added to a ${existing.status.toLowerCase()} lead.`,
        400
      );
    }

    const now = new Date().toISOString();
    const interactionLabel = payload.interactionType
      ? `${payload.interactionType.charAt(0)}${payload.interactionType.slice(1).toLowerCase()} Follow-Up`
      : 'Customer Follow-Up';

    const updated: CustomerLead = {
      ...existing,
      lastFollowUpAt: now,
      nextFollowUpDate:
        payload.nextFollowUpDate !== undefined
          ? payload.nextFollowUpDate.trim() || undefined
          : existing.nextFollowUpDate,
      updatedAt: now,
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: interactionLabel,
          note: payload.nextFollowUpDate?.trim()
            ? `${note} (Next follow-up: ${payload.nextFollowUpDate.trim()})`
            : note,
          timestamp: now,
          actorName: salesperson.name,
        },
        ...existing.activities,
      ],
    };

    operationsStore.leads[idx] = updated;
    return this.cloneLead(updated);
  }

  async updateLeadDetails(
    payload: UpdateLeadDetailsPayload
  ): Promise<CustomerLead> {
    await this.simulateLatency(200);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const idx = operationsStore.leads.findIndex((l) => l.id === payload.leadId);
    const existing = this.assertLeadOwnership(operationsStore.leads[idx], salesperson.id);

    if (payload.phoneNumber !== undefined && !isValidMobileNumber(payload.phoneNumber)) {
      throw new ApiError('Please enter a valid 10-digit mobile number.', 400);
    }

    const now = new Date().toISOString();
    const nextCapacity =
      payload.estimatedCapacityKw !== undefined && payload.estimatedCapacityKw > 0
        ? payload.estimatedCapacityKw
        : existing.estimatedCapacityKw;

    const updated: CustomerLead = {
      ...existing,
      customerName: payload.customerName?.trim() || existing.customerName,
      phoneNumber: payload.phoneNumber?.trim() || existing.phoneNumber,
      email:
        payload.email !== undefined ? payload.email.trim() || undefined : existing.email,
      address: payload.address?.trim() || existing.address,
      inquiryType: payload.inquiryType?.trim() || existing.inquiryType,
      estimatedCapacityKw: nextCapacity,
      estimatedValueInr:
        payload.estimatedCapacityKw !== undefined && payload.estimatedCapacityKw > 0
          ? Math.round(nextCapacity * 55000)
          : existing.estimatedValueInr,
      propertyType: payload.propertyType || existing.propertyType,
      notes: payload.notes !== undefined ? payload.notes.trim() : existing.notes,
      nextFollowUpDate:
        payload.nextFollowUpDate !== undefined
          ? payload.nextFollowUpDate.trim() || undefined
          : existing.nextFollowUpDate,
      additionalRemarks:
        payload.additionalRemarks !== undefined
          ? payload.additionalRemarks.trim() || undefined
          : existing.additionalRemarks,
      updatedAt: now,
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: 'Lead Details Updated',
          note: 'Updated customer requirement or follow-up details.',
          timestamp: now,
          actorName: salesperson.name,
        },
        ...existing.activities,
      ],
    };

    operationsStore.leads[idx] = updated;
    return this.cloneLead(updated);
  }

  async markAdminFeedbackRead(
    leadId: string,
    feedbackId: string
  ): Promise<CustomerLead> {
    await this.simulateLatency(120);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const idx = operationsStore.leads.findIndex((l) => l.id === leadId);
    const existing = this.assertLeadOwnership(operationsStore.leads[idx], salesperson.id);

    const updatedFeedback = (existing.adminFeedback || []).map((f) =>
      f.id === feedbackId ? { ...f, isRead: true } : f
    );

    const updated: CustomerLead = {
      ...existing,
      adminFeedback: updatedFeedback,
    };

    operationsStore.leads[idx] = updated;
    return this.cloneLead(updated);
  }

  async replyToAdminFeedback(
    leadId: string,
    feedbackId: string,
    reply: string
  ): Promise<CustomerLead> {
    await this.simulateLatency(200);
    const salesperson = await this.requireAuthenticatedSalesperson();

    const trimmed = reply.trim();
    if (!trimmed) {
      throw new ApiError('Reply message cannot be empty.', 400);
    }

    const idx = operationsStore.leads.findIndex((l) => l.id === leadId);
    const existing = this.assertLeadOwnership(operationsStore.leads[idx], salesperson.id);

    const now = new Date().toISOString();
    const updatedFeedback = (existing.adminFeedback || []).map((f) =>
      f.id === feedbackId
        ? { ...f, isRead: true, salespersonReply: trimmed, repliedAt: now }
        : f
    );

    const updated: CustomerLead = {
      ...existing,
      updatedAt: now,
      adminFeedback: updatedFeedback,
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: 'Response to Admin Feedback',
          note: trimmed,
          timestamp: now,
          actorName: salesperson.name,
        },
        ...existing.activities,
      ],
    };

    operationsStore.leads[idx] = updated;
    return this.cloneLead(updated);
  }
}

export const salespersonService = new SalespersonService();
