import { APP_CONFIG } from '../../config';
import { AdminCustomer, AdminTicket } from '../../types/admin';
import {
  SubmitForAdminReviewPayload,
  SubmitTechnicianDailyReportPayload,
  TechnicianActivityItem,
  TechnicianAvailabilityStatus,
  TechnicianDailyReport,
  TechnicianDashboardSummary,
  TechnicianProfile,
} from '../../types/technician';
import { TicketImage, TicketStatus } from '../../types/ticket';
import { ApiError } from '../../utils/errors';
import { getTicketCategoryLabel } from '../../utils/formatters';
import { authService } from '../auth/authService';
import { operationsStore } from '../shared/operationsStore';
import { secureStorage } from '../storage/secureStorage';
import { INITIAL_TECHNICIAN_DAILY_REPORTS } from './mockTechnicianData';

/**
 * Technician Operations Mock Service
 *
 * Enforces strict role-based and ownership-based access controls at the service layer:
 * - Requires an active TECHNICIAN session.
 * - Filters and guards tickets/reports strictly by the authenticated technician's ID.
 * - Enforces workflow transitions: ASSIGNED -> IN_PROGRESS -> AWAITING_ADMIN_REVIEW.
 * - Forbids technicians from assigning/reassigning tickets or permanently resolving tickets.
 */
class TechnicianService {
  private dailyReports: TechnicianDailyReport[] =
    INITIAL_TECHNICIAN_DAILY_REPORTS.map((r) => ({ ...r }));

  private async simulateLatency(ms = 200): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async requireAuthenticatedTechnician(): Promise<TechnicianProfile> {
    const [role, tech] = await Promise.all([
      authService.getStoredRole(),
      authService.getCachedTechnicianUser(),
    ]);

    if (role !== 'TECHNICIAN' || !tech) {
      throw new ApiError('Unauthorized: Technician session required.', 403);
    }

    const storeTech = operationsStore.technicians.find((t) => t.id === tech.id);
    if (!storeTech) {
      return tech;
    }

    return {
      id: storeTech.id,
      name: storeTech.name,
      phoneNumber: storeTech.phoneNumber,
      email: storeTech.email,
      avatarUrl: storeTech.avatarUrl,
      rating: storeTech.rating,
      specialization: storeTech.specialization,
      availability: storeTech.availability,
      serviceZone: storeTech.serviceZone,
      maxCapacity: storeTech.maxCapacity,
      completedJobsCount: storeTech.completedJobsCount,
      avgResolutionHours: storeTech.avgResolutionHours,
      joinedAt: storeTech.joinedAt,
    };
  }

  private assertTicketOwnership(ticket: AdminTicket | undefined, techId: string): AdminTicket {
    if (!ticket) {
      throw new ApiError('Ticket not found.', 404);
    }
    if (!ticket.technician || ticket.technician.id !== techId) {
      throw new ApiError(
        'Access denied: You can only view or update tickets assigned to you.',
        403
      );
    }
    return ticket;
  }

  async getDashboardSummary(): Promise<TechnicianDashboardSummary> {
    await this.simulateLatency();
    const technician = await this.requireAuthenticatedTechnician();

    const myTickets = operationsStore.tickets.filter(
      (t) => t.technician?.id === technician.id
    );

    const newAssignments = myTickets.filter((t) => t.status === 'ASSIGNED').length;
    const inProgressCount = myTickets.filter((t) => t.status === 'IN_PROGRESS').length;
    const awaitingReviewCount = myTickets.filter(
      (t) => t.status === 'AWAITING_ADMIN_REVIEW'
    ).length;
    const completedCount = myTickets.filter(
      (t) => t.status === 'RESOLVED' || t.status === 'CLOSED'
    ).length;

    const recentActivity: TechnicianActivityItem[] = [...myTickets]
      .sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 5)
      .map((t) => {
        const latestUpdate = t.updates?.[t.updates.length - 1];
        return {
          id: `tech_act_${t.id}`,
          ticketId: t.id,
          ticketNumber: t.ticketNumber,
          title: `#${t.ticketNumber} · ${t.categoryLabel || getTicketCategoryLabel(t.category)}`,
          message:
            latestUpdate?.message ||
            `${t.customerName}${t.customerCity ? ` (${t.customerCity})` : ''}`,
          status: t.status,
          timestamp: t.updatedAt,
        };
      });

    return {
      technician,
      totalAssigned: myTickets.length,
      newAssignments,
      inProgressCount,
      awaitingReviewCount,
      completedCount,
      recentActivity,
    };
  }

  async getAssignedTickets(filters?: {
    status?: TicketStatus | 'ALL' | 'COMPLETED';
    search?: string;
  }): Promise<AdminTicket[]> {
    await this.simulateLatency();
    const technician = await this.requireAuthenticatedTechnician();

    let result = operationsStore.tickets.filter(
      (t) => t.technician?.id === technician.id
    );

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'COMPLETED') {
        result = result.filter(
          (t) => t.status === 'RESOLVED' || t.status === 'CLOSED'
        );
      } else {
        result = result.filter((t) => t.status === filters.status);
      }
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          (t.categoryLabel || '').toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (t.customerCity || '').toLowerCase().includes(q) ||
          (t.installationName || '').toLowerCase().includes(q)
      );
    }

    return result.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getAssignedTicketById(ticketId: string): Promise<{
    ticket: AdminTicket;
    customer?: AdminCustomer;
  }> {
    await this.simulateLatency(160);
    const technician = await this.requireAuthenticatedTechnician();

    const found = operationsStore.tickets.find(
      (t) => t.id === ticketId || t.ticketNumber.toLowerCase() === ticketId.toLowerCase()
    );
    const ticket = this.assertTicketOwnership(found, technician.id);
    const customer = operationsStore.customers.find((c) => c.id === ticket.customerId);

    return {
      ticket: { ...ticket, images: [...ticket.images], updates: [...(ticket.updates || [])] },
      customer: customer ? { ...customer } : undefined,
    };
  }

  async acknowledgeAssignment(ticketId: string): Promise<AdminTicket> {
    await this.simulateLatency(200);
    const technician = await this.requireAuthenticatedTechnician();
    const idx = operationsStore.tickets.findIndex((t) => t.id === ticketId);
    const existing = this.assertTicketOwnership(operationsStore.tickets[idx], technician.id);

    if (existing.status !== 'ASSIGNED') {
      throw new ApiError('Only newly assigned tickets can be acknowledged.', 400);
    }

    const now = new Date().toISOString();
    const updated: AdminTicket = {
      ...existing,
      acknowledgedAt: existing.acknowledgedAt || now,
      updatedAt: now,
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title: 'Assignment Acknowledged',
          message: `${technician.name} acknowledged the assignment and scheduled the site visit.`,
          timestamp: now,
        },
      ],
    };

    operationsStore.tickets[idx] = updated;
    return { ...updated };
  }

  async startRepair(ticketId: string): Promise<AdminTicket> {
    await this.simulateLatency(220);
    const technician = await this.requireAuthenticatedTechnician();
    const idx = operationsStore.tickets.findIndex((t) => t.id === ticketId);
    const existing = this.assertTicketOwnership(operationsStore.tickets[idx], technician.id);

    if (existing.status !== 'ASSIGNED') {
      throw new ApiError('Repair can only be started on an assigned ticket.', 400);
    }

    const now = new Date().toISOString();
    const updated: AdminTicket = {
      ...existing,
      status: 'IN_PROGRESS',
      acknowledgedAt: existing.acknowledgedAt || now,
      inProgressAt: existing.inProgressAt || now,
      updatedAt: now,
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title: 'Repair Started',
          message: `${technician.name} arrived on site and started diagnostics & repair.`,
          timestamp: now,
        },
      ],
    };

    operationsStore.tickets[idx] = updated;
    operationsStore.recalculateTechnicianLoads();
    operationsStore.recalculateCustomerCounts();
    return { ...updated };
  }

  async addRepairNote(ticketId: string, note: string): Promise<AdminTicket> {
    await this.simulateLatency(180);
    const technician = await this.requireAuthenticatedTechnician();
    const trimmed = note.trim();
    if (!trimmed) {
      throw new ApiError('Repair note cannot be empty.', 400);
    }

    const idx = operationsStore.tickets.findIndex((t) => t.id === ticketId);
    const existing = this.assertTicketOwnership(operationsStore.tickets[idx], technician.id);

    if (existing.status !== 'ASSIGNED' && existing.status !== 'IN_PROGRESS') {
      throw new ApiError('Notes can only be added to active assigned or in-progress jobs.', 400);
    }

    const now = new Date().toISOString();
    const updated: AdminTicket = {
      ...existing,
      updatedAt: now,
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title: 'Technician Field Note',
          message: trimmed,
          timestamp: now,
        },
      ],
    };

    operationsStore.tickets[idx] = updated;
    return { ...updated };
  }

  async submitForAdminReview(payload: SubmitForAdminReviewPayload): Promise<AdminTicket> {
    await this.simulateLatency(260);
    const technician = await this.requireAuthenticatedTechnician();
    const idx = operationsStore.tickets.findIndex((t) => t.id === payload.ticketId);
    const existing = this.assertTicketOwnership(operationsStore.tickets[idx], technician.id);

    if (existing.status !== 'IN_PROGRESS') {
      throw new ApiError(
        'Only jobs currently In Progress can be submitted for Admin Review.',
        400
      );
    }

    const notes = payload.repairNotes.trim();
    if (!notes) {
      throw new ApiError('Please enter repair completion notes before submitting.', 400);
    }

    const now = new Date().toISOString();

    const newBeforeImages: TicketImage[] = payload.beforePhotos.map((p, index) => ({
      id: p.id || `img_before_${Date.now()}_${index}`,
      url: p.uri,
      stage: 'BEFORE_REPAIR',
      caption: p.caption || 'Before repair inspection photo',
      uploadedAt: now,
      uploadedBy: 'TECHNICIAN',
    }));

    const newAfterImages: TicketImage[] = payload.afterPhotos.map((p, index) => ({
      id: p.id || `img_after_${Date.now()}_${index}`,
      url: p.uri,
      stage: 'AFTER_REPAIR',
      caption: p.caption || 'After repair verification photo',
      uploadedAt: now,
      uploadedBy: 'TECHNICIAN',
    }));

    const existingIds = new Set(existing.images.map((i) => i.id));
    const mergedImages = [
      ...existing.images,
      ...newBeforeImages.filter((i) => !existingIds.has(i.id)),
      ...newAfterImages.filter((i) => !existingIds.has(i.id)),
    ];

    const updated: AdminTicket = {
      ...existing,
      status: 'AWAITING_ADMIN_REVIEW',
      submittedForReviewAt: now,
      updatedAt: now,
      images: mergedImages,
      resolution: {
        resolvedAt: now,
        technicianNotes: notes,
        rootCause: payload.rootCause?.trim() || existing.resolution?.rootCause,
        partsReplaced:
          payload.partsReplaced && payload.partsReplaced.length > 0
            ? payload.partsReplaced
            : existing.resolution?.partsReplaced,
      },
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title: 'Submitted for Admin Review',
          message: `${technician.name} marked repair work complete and submitted for Operations Admin approval.`,
          timestamp: now,
        },
      ],
    };

    operationsStore.tickets[idx] = updated;
    operationsStore.recalculateTechnicianLoads();
    operationsStore.recalculateCustomerCounts();
    return { ...updated };
  }

  async getDailyReports(): Promise<TechnicianDailyReport[]> {
    await this.simulateLatency();
    const technician = await this.requireAuthenticatedTechnician();

    return this.dailyReports
      .filter((r) => r.technicianId === technician.id)
      .sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
  }

  async getDailyReportById(reportId: string): Promise<TechnicianDailyReport> {
    await this.simulateLatency(150);
    const technician = await this.requireAuthenticatedTechnician();

    const report = this.dailyReports.find((r) => r.id === reportId);
    if (!report) {
      throw new ApiError('Daily work report not found.', 404);
    }
    if (report.technicianId !== technician.id) {
      throw new ApiError('Access denied: You can only view your own daily reports.', 403);
    }
    return { ...report };
  }

  async submitDailyReport(
    payload: SubmitTechnicianDailyReportPayload
  ): Promise<TechnicianDailyReport> {
    await this.simulateLatency(240);
    const technician = await this.requireAuthenticatedTechnician();

    if (!payload.workCompleted.trim()) {
      throw new ApiError('Work completed summary is required.', 400);
    }

    const now = new Date().toISOString();
    const newReport: TechnicianDailyReport = {
      id: `tdr_${Date.now()}`,
      technicianId: technician.id,
      technicianName: technician.name,
      date: payload.date || now.slice(0, 10),
      ticketIds: payload.ticketIds,
      ticketNumbers: payload.ticketNumbers,
      workCompleted: payload.workCompleted.trim(),
      pendingWork: payload.pendingWork?.trim() || undefined,
      problemsEncountered: payload.problemsEncountered?.trim() || undefined,
      additionalNotes: payload.additionalNotes?.trim() || undefined,
      totalJobsCompleted: Math.max(0, payload.totalJobsCompleted),
      hoursSpent: payload.hoursSpent,
      status: payload.status || 'COMPLETED',
      submittedAt: now,
    };

    this.dailyReports = [newReport, ...this.dailyReports];

    // Mirror into shared Admin workReports view for session consistency
    operationsStore.workReports = [
      {
        id: `dwr_${Date.now()}`,
        technicianId: technician.id,
        date: now,
        ticketId: payload.ticketIds[0],
        ticketNumber: payload.ticketNumbers.join(', ') || undefined,
        location: technician.serviceZone,
        summary: newReport.workCompleted,
        hoursSpent: payload.hoursSpent ?? 4.0,
        status: newReport.status,
      },
      ...operationsStore.workReports,
    ];

    return { ...newReport };
  }

  async updateAvailability(
    availability: TechnicianAvailabilityStatus
  ): Promise<TechnicianProfile> {
    await this.simulateLatency(160);
    const technician = await this.requireAuthenticatedTechnician();

    const idx = operationsStore.technicians.findIndex((t) => t.id === technician.id);
    if (idx !== -1) {
      operationsStore.technicians[idx] = {
        ...operationsStore.technicians[idx],
        availability,
      };
    }

    const updatedProfile: TechnicianProfile = {
      ...technician,
      availability,
    };

    await secureStorage.setItem(
      APP_CONFIG.storageKeys.technicianSession,
      JSON.stringify(updatedProfile)
    );

    return updatedProfile;
  }
}

export const technicianService = new TechnicianService();
