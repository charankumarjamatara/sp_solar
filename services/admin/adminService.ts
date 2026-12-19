import {
  AdminActivityItem,
  AdminCustomer,
  AdminDashboardSummary,
  AdminReportsData,
  AdminTechnician,
  AdminTicket,
  CustomerLead,
  DailyWorkReport,
  LeadStatus,
  ReportPeriod,
  Salesperson,
  TechnicianAvailability,
  TicketPriority,
} from '../../types/admin';
import { TicketCategory, TicketStatus } from '../../types/ticket';
import { ApiError } from '../../utils/errors';
import { getTicketCategoryLabel, getTicketStatusLabel } from '../../utils/formatters';
import { authService } from '../auth/authService';
import { operationsStore } from '../shared/operationsStore';

/**
 * Admin Operations Mock Service
 *
 * Uses the shared in-memory operationsStore so Admin and Technician workflows
 * reflect each other cleanly during frontend demonstration.
 */
class AdminService {
  private get tickets() {
    return operationsStore.tickets;
  }
  private get technicians() {
    return operationsStore.technicians;
  }
  private get workReports() {
    return operationsStore.workReports;
  }
  private get customers() {
    return operationsStore.customers;
  }
  private get leads() {
    return operationsStore.leads;
  }
  private get salespersons() {
    return operationsStore.salespersons;
  }

  private async simulateLatency(ms = 220): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private recalculateTechnicianLoads(): void {
    operationsStore.recalculateTechnicianLoads();
  }

  private recalculateCustomerCounts(): void {
    operationsStore.recalculateCustomerCounts();
  }

  private async requireAuthenticatedAdmin(): Promise<void> {
    const [role, cached] = await Promise.all([
      authService.getStoredRole(),
      authService.getCachedAdminUser(),
    ]);
    if (role !== 'ADMIN' || !cached) {
      throw new ApiError('Unauthorized: Operations Admin session required.', 403);
    }
  }

  private notifyCustomerTicketEvent(
    ticket: AdminTicket,
    type: 'TECHNICIAN_ASSIGNED' | 'TICKET_RESOLVED' | 'STATUS_UPDATED',
    title: string,
    body: string
  ): void {
    if (ticket.customerId !== 'cus_1' && !ticket.customerId.startsWith('cus_demo')) {
      return;
    }
    try {
      const { notificationService } = require('../notifications/notificationService');
      notificationService.addNotification({
        customerId: ticket.customerId,
        type,
        title,
        body,
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        category: 'TICKET',
      });
    } catch {
      // Ignore if notification service is unavailable
    }
  }

  async getDashboardSummary(): Promise<AdminDashboardSummary> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    this.recalculateTechnicianLoads();

    const totalTickets = this.tickets.length;
    const raisedTicketsCount = this.tickets.filter(
      (t) => t.status === 'RAISED' && !t.technician
    ).length;
    const resolvedTickets = this.tickets.filter(
      (t) => t.status === 'RESOLVED' || t.status === 'CLOSED'
    ).length;
    const assignedTicketsCount = this.tickets.filter(
      (t) =>
        t.status !== 'RESOLVED' &&
        t.status !== 'CLOSED' &&
        (t.status === 'ASSIGNED' ||
          t.status === 'IN_PROGRESS' ||
          t.status === 'AWAITING_ADMIN_REVIEW' ||
          Boolean(t.technician))
    ).length;
    const openPendingTickets = this.tickets.filter(
      (t) => t.status === 'RAISED' || t.status === 'ASSIGNED'
    ).length;
    const inProgressTickets = this.tickets.filter((t) => t.status === 'IN_PROGRESS').length;

    const totalTechnicians = this.technicians.length;
    const availableTechnicians = this.technicians.filter(
      (t) => t.availability === 'AVAILABLE'
    ).length;
    const onSiteTechnicians = this.technicians.filter(
      (t) => t.availability === 'ON_SITE'
    ).length;
    const busyOrOffDutyTechnicians = totalTechnicians - availableTechnicians - onSiteTechnicians;

    const newLeadsCount = this.leads.filter((l) => l.status === 'NEW').length;
    const activePipelineLeads = this.leads.filter(
      (l) => !['CONVERTED', 'LOST', 'REJECTED'].includes(l.status)
    ).length;

    const sortedTickets = [...this.tickets].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const sortedLeads = [...this.leads].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    const ticketActivities: AdminActivityItem[] = sortedTickets.slice(0, 4).map((t) => ({
      id: `act_t_${t.id}`,
      type: 'TICKET',
      title: `#${t.ticketNumber} · ${t.categoryLabel || getTicketCategoryLabel(t.category)}`,
      subtitle: `${t.customerName} · ${getTicketStatusLabel(t.status)}${t.technician ? ` (${t.technician.name})` : ' (Unassigned)'}`,
      timestamp: t.updatedAt,
      targetRoute: `/(admin)/tickets/${t.id}`,
    }));

    const leadActivities: AdminActivityItem[] = sortedLeads.slice(0, 2).map((l) => ({
      id: `act_l_${l.id}`,
      type: 'LEAD',
      title: `${l.leadNumber} · ${l.customerName}`,
      subtitle: `${l.estimatedCapacityKw} kW · ${l.salespersonName}`,
      timestamp: l.updatedAt,
      targetRoute: `/(admin)/leads/${l.id}`,
    }));

    const recentActivity = [...ticketActivities, ...leadActivities]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);

    const nowLabel = new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    return {
      totalTickets,
      openPendingTickets,
      raisedTicketsCount,
      assignedTicketsCount,
      inProgressTickets,
      resolvedTickets,
      totalTechnicians,
      availableTechnicians,
      onSiteTechnicians,
      busyOrOffDutyTechnicians,
      totalCustomers: this.customers.length,
      newLeadsCount,
      activePipelineLeads,
      dailySummary: {
        dateLabel: nowLabel,
        raisedToday: this.tickets.filter(
          (t) => Date.now() - new Date(t.createdAt).getTime() < 1000 * 60 * 60 * 24
        ).length,
        resolvedToday: this.tickets.filter(
          (t) =>
            t.resolvedAt && Date.now() - new Date(t.resolvedAt).getTime() < 1000 * 60 * 60 * 24
        ).length,
        activeSiteVisits: onSiteTechnicians,
        newLeadsToday: this.leads.filter(
          (l) => Date.now() - new Date(l.createdAt).getTime() < 1000 * 60 * 60 * 24
        ).length,
        avgResolutionHours: 4.1,
        slaCompliancePct: 94,
      },
      recentActivity,
    };
  }

  async getTickets(filters?: {
    status?: TicketStatus | 'ALL' | 'OPEN_PENDING' | 'ASSIGNED' | 'COMPLETED' | 'RAISED';
    priority?: TicketPriority | 'ALL';
    search?: string;
    technicianId?: string;
    customerId?: string;
  }): Promise<AdminTicket[]> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    let result = [...this.tickets];

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'OPEN_PENDING') {
        result = result.filter((t) => t.status === 'RAISED' || t.status === 'ASSIGNED');
      } else if (filters.status === 'COMPLETED') {
        result = result.filter(
          (t) => t.status === 'RESOLVED' || t.status === 'CLOSED'
        );
      } else if (filters.status === 'ASSIGNED') {
        result = result.filter(
          (t) =>
            t.status === 'ASSIGNED' ||
            t.status === 'IN_PROGRESS' ||
            t.status === 'AWAITING_ADMIN_REVIEW'
        );
      } else {
        result = result.filter((t) => t.status === filters.status);
      }
    }

    if (filters?.priority && filters.priority !== 'ALL') {
      result = result.filter((t) => t.priority === filters.priority);
    }

    if (filters?.technicianId) {
      result = result.filter((t) => t.technician?.id === filters.technicianId);
    }

    if (filters?.customerId) {
      result = result.filter((t) => t.customerId === filters.customerId);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          (t.categoryLabel || '').toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (t.technician?.name || '').toLowerCase().includes(q)
      );
    }

    return result.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getTicketById(ticketId: string): Promise<AdminTicket> {
    await this.simulateLatency(150);
    await this.requireAuthenticatedAdmin();
    const ticket = this.tickets.find(
      (t) => t.id === ticketId || t.ticketNumber.toLowerCase() === ticketId.toLowerCase()
    );
    if (!ticket) {
      throw new Error('Ticket not found');
    }
    return { ...ticket, images: [...ticket.images], updates: [...(ticket.updates || [])] };
  }

  async assignTicket(
    ticketId: string,
    technicianId: string,
    note?: string
  ): Promise<AdminTicket> {
    await this.simulateLatency(250);
    await this.requireAuthenticatedAdmin();
    const tech = this.technicians.find((t) => t.id === technicianId);
    if (!tech) {
      throw new Error('Selected technician not found');
    }

    const index = this.tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) {
      throw new Error('Ticket not found');
    }

    const existing = this.tickets[index];
    if (existing.status === 'RESOLVED' || existing.status === 'CLOSED') {
      throw new ApiError(
        'Cannot assign or reassign a ticket that is already Resolved or Closed.',
        400
      );
    }
    const now = new Date().toISOString();
    const isReassign = Boolean(existing.technician && existing.technician.id !== tech.id);
    const nextStatus: TicketStatus =
      existing.status === 'RAISED' ? 'ASSIGNED' : existing.status;

    const updateEntry = {
      id: `upd_${Date.now()}`,
      title: isReassign ? 'Technician Reassigned' : 'Technician Assigned',
      message:
        note?.trim() ||
        `${tech.name} (${tech.serviceZone}) ${isReassign ? 'reassigned' : 'assigned'} by Operations Admin.`,
      timestamp: now,
    };

    const updatedTicket: AdminTicket = {
      ...existing,
      status: nextStatus,
      assignedAt: existing.assignedAt || now,
      updatedAt: now,
      technician: {
        id: tech.id,
        name: tech.name,
        phoneNumber: tech.phoneNumber,
        email: tech.email,
        specialization: tech.specialization,
        rating: tech.rating,
        assignedAt: now,
      },
      updates: [...(existing.updates || []), updateEntry],
    };

    this.tickets[index] = updatedTicket;
    this.recalculateTechnicianLoads();
    this.recalculateCustomerCounts();
    this.notifyCustomerTicketEvent(
      updatedTicket,
      'TECHNICIAN_ASSIGNED',
      isReassign ? 'Technician Reassigned' : 'Technician Assigned',
      `${tech.name} has been assigned to service ticket #${updatedTicket.ticketNumber}.`
    );
    return { ...updatedTicket };
  }

  async reviewSubmittedTicket(
    ticketId: string,
    decision: 'APPROVE' | 'RETURN',
    note?: string
  ): Promise<AdminTicket> {
    await this.simulateLatency(220);
    await this.requireAuthenticatedAdmin();
    const index = this.tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) {
      throw new Error('Ticket not found');
    }

    const existing = this.tickets[index];
    if (existing.status !== 'AWAITING_ADMIN_REVIEW') {
      throw new Error('Only tickets awaiting review can be approved or returned.');
    }

    const trimmedNote = note?.trim();
    if (decision === 'RETURN' && !trimmedNote) {
      throw new Error('Please add a note explaining what needs to be fixed.');
    }

    const now = new Date().toISOString();
    const nextStatus: TicketStatus =
      decision === 'APPROVE' ? 'RESOLVED' : 'IN_PROGRESS';

    const updatedTicket: AdminTicket = {
      ...existing,
      status: nextStatus,
      updatedAt: now,
      resolvedAt: decision === 'APPROVE' ? now : existing.resolvedAt,
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title:
            decision === 'APPROVE'
              ? 'Approved & Completed'
              : 'Returned to Technician',
          message:
            trimmedNote ||
            (decision === 'APPROVE'
              ? 'Admin reviewed the repair photos and approved completion.'
              : 'Admin returned this job for additional repair work.'),
          timestamp: now,
        },
      ],
    };

    this.tickets[index] = updatedTicket;
    if (decision === 'APPROVE' && existing.technician?.id) {
      const techIdx = operationsStore.technicians.findIndex(
        (t) => t.id === existing.technician!.id
      );
      if (techIdx !== -1) {
        operationsStore.technicians[techIdx] = {
          ...operationsStore.technicians[techIdx],
          completedJobsCount:
            operationsStore.technicians[techIdx].completedJobsCount + 1,
        };
      }
    }
    this.recalculateTechnicianLoads();
    this.recalculateCustomerCounts();

    this.notifyCustomerTicketEvent(
      updatedTicket,
      decision === 'APPROVE' ? 'TICKET_RESOLVED' : 'STATUS_UPDATED',
      decision === 'APPROVE' ? 'Ticket Resolved' : 'Repair Continuing',
      decision === 'APPROVE'
        ? `Your service ticket #${updatedTicket.ticketNumber} has been reviewed and resolved.`
        : `Additional follow-up work is underway on ticket #${updatedTicket.ticketNumber}.`
    );

    return { ...updatedTicket };
  }

  async updateTicketStatus(
    ticketId: string,
    status: TicketStatus,
    note?: string
  ): Promise<AdminTicket> {
    await this.simulateLatency(220);
    await this.requireAuthenticatedAdmin();
    const index = this.tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) {
      throw new Error('Ticket not found');
    }

    const existing = this.tickets[index];
    if (
      (status === 'ASSIGNED' ||
        status === 'IN_PROGRESS' ||
        status === 'AWAITING_ADMIN_REVIEW') &&
      !existing.technician
    ) {
      throw new ApiError(
        'Assign a technician before moving this ticket to an active field stage.',
        400
      );
    }
    const now = new Date().toISOString();
    const statusLabel = getTicketStatusLabel(status);

    const updatedTicket: AdminTicket = {
      ...existing,
      status,
      updatedAt: now,
      assignedAt:
        status === 'ASSIGNED' && !existing.assignedAt ? now : existing.assignedAt,
      inProgressAt:
        status === 'IN_PROGRESS' && !existing.inProgressAt ? now : existing.inProgressAt,
      resolvedAt:
        status === 'RESOLVED' && !existing.resolvedAt ? now : existing.resolvedAt,
      closedAt: status === 'CLOSED' && !existing.closedAt ? now : existing.closedAt,
      updates: [
        ...(existing.updates || []),
        {
          id: `upd_${Date.now()}`,
          title: `Status Updated to ${statusLabel}`,
          message: note?.trim() || `Admin updated ticket status to ${statusLabel}.`,
          timestamp: now,
        },
      ],
    };

    this.tickets[index] = updatedTicket;
    this.recalculateTechnicianLoads();
    this.recalculateCustomerCounts();
    this.notifyCustomerTicketEvent(
      updatedTicket,
      status === 'RESOLVED' ? 'TICKET_RESOLVED' : 'STATUS_UPDATED',
      `Status Updated: ${statusLabel}`,
      `Ticket #${updatedTicket.ticketNumber} is now ${statusLabel}.`
    );
    return { ...updatedTicket };
  }

  async getTechnicians(filters?: {
    availability?: TechnicianAvailability | 'ALL';
    search?: string;
  }): Promise<AdminTechnician[]> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    this.recalculateTechnicianLoads();

    let result = [...this.technicians];
    if (filters?.availability && filters.availability !== 'ALL') {
      result = result.filter((t) => t.availability === filters.availability);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.specialization || '').toLowerCase().includes(q) ||
          t.serviceZone.toLowerCase().includes(q)
      );
    }

    return result;
  }

  async getTechnicianById(technicianId: string): Promise<{
    technician: AdminTechnician;
    assignedTickets: AdminTicket[];
    workReports: DailyWorkReport[];
  }> {
    await this.simulateLatency(180);
    await this.requireAuthenticatedAdmin();
    this.recalculateTechnicianLoads();

    const technician = this.technicians.find((t) => t.id === technicianId);
    if (!technician) {
      throw new Error('Technician not found');
    }

    const assignedTickets = this.tickets
      .filter((t) => t.technician?.id === technicianId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    const mergedById = new Map<string, DailyWorkReport>();
    this.workReports
      .filter((r) => r.technicianId === technicianId)
      .forEach((r) => {
        mergedById.set(r.id, {
          ...r,
          attachments: r.attachments ? [...r.attachments] : [],
        });
      });

    // Ensure seeded technician reports not yet in INITIAL_DAILY_WORK_REPORTS are also visible
    operationsStore.technicianDailyReports
      .filter((tr) => tr.technicianId === technicianId)
      .forEach((tr) => {
        if (!mergedById.has(tr.id)) {
          mergedById.set(tr.id, {
            id: tr.id,
            technicianId: tr.technicianId,
            technicianName: tr.technicianName,
            date: tr.date,
            ticketId: tr.ticketIds[0],
            ticketNumber: tr.ticketNumbers.join(', ') || undefined,
            location: technician.serviceZone,
            summary: tr.workCompleted,
            pendingWork: tr.pendingWork,
            problemsEncountered: tr.problemsEncountered,
            additionalNotes: tr.additionalNotes,
            totalJobsCompleted: tr.totalJobsCompleted,
            hoursSpent: tr.hoursSpent ?? 4.0,
            status: tr.status,
            attachments: tr.attachments ? [...tr.attachments] : [],
          });
        }
      });

    const workReports = Array.from(mergedById.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return {
      technician: { ...technician },
      assignedTickets,
      workReports,
    };
  }

  async getCustomers(search?: string): Promise<AdminCustomer[]> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    this.recalculateCustomerCounts();

    let result = [...this.customers];
    if (search?.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phoneNumber.toLowerCase().includes(q) ||
          c.address.city.toLowerCase().includes(q) ||
          c.address.street.toLowerCase().includes(q)
      );
    }

    return result;
  }

  async getCustomerById(customerId: string): Promise<{
    customer: AdminCustomer;
    tickets: AdminTicket[];
  }> {
    await this.simulateLatency(180);
    await this.requireAuthenticatedAdmin();
    this.recalculateCustomerCounts();

    const customer = this.customers.find((c) => c.id === customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    const tickets = this.tickets
      .filter((t) => t.customerId === customerId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return {
      customer: { ...customer },
      tickets,
    };
  }

  async getLeads(filters?: {
    status?: LeadStatus | 'ALL';
    salespersonId?: string;
    search?: string;
  }): Promise<CustomerLead[]> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    let result = [...this.leads];

    if (filters?.status && filters.status !== 'ALL') {
      result = result.filter((l) => l.status === filters.status);
    }

    if (filters?.salespersonId) {
      result = result.filter((l) => l.salespersonId === filters.salespersonId);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (l) =>
          l.leadNumber.toLowerCase().includes(q) ||
          l.customerName.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          l.address.toLowerCase().includes(q) ||
          l.salespersonName.toLowerCase().includes(q)
      );
    }

    return result.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getLeadById(leadId: string): Promise<CustomerLead> {
    await this.simulateLatency(150);
    await this.requireAuthenticatedAdmin();
    const lead = this.leads.find(
      (l) => l.id === leadId || l.leadNumber.toLowerCase() === leadId.toLowerCase()
    );
    if (!lead) {
      throw new Error('Lead not found');
    }
    return {
      ...lead,
      activities: [...lead.activities],
      adminFeedback: lead.adminFeedback ? [...lead.adminFeedback] : [],
    };
  }

  async updateLeadStatus(
    leadId: string,
    status: LeadStatus,
    note?: string
  ): Promise<CustomerLead> {
    await this.simulateLatency(220);
    await this.requireAuthenticatedAdmin();
    const index = this.leads.findIndex((l) => l.id === leadId);
    if (index === -1) {
      throw new Error('Lead not found');
    }

    const existing = this.leads[index];
    const now = new Date().toISOString();
    const trimmedNote = note?.trim();

    const nextAdminFeedback = trimmedNote
      ? [
          {
            id: `af_${Date.now()}`,
            message: trimmedNote,
            createdAt: now,
            adminName: 'Operations Admin',
            isRead: false,
          },
          ...(existing.adminFeedback || []),
        ]
      : existing.adminFeedback;

    const updatedLead: CustomerLead = {
      ...existing,
      status,
      updatedAt: now,
      adminFeedback: nextAdminFeedback,
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: `Lead Status: ${status.replace(/_/g, ' ')}`,
          note:
            trimmedNote ||
            `Status updated from ${existing.status.replace(/_/g, ' ')} to ${status.replace(/_/g, ' ')}.`,
          timestamp: now,
          actorName: 'Operations Admin',
        },
        ...existing.activities,
      ],
    };

    this.leads[index] = updatedLead;
    return {
      ...updatedLead,
      activities: [...updatedLead.activities],
      adminFeedback: updatedLead.adminFeedback ? [...updatedLead.adminFeedback] : [],
    };
  }

  async addLeadFeedback(leadId: string, message: string): Promise<CustomerLead> {
    await this.simulateLatency(180);
    await this.requireAuthenticatedAdmin();
    const trimmed = message.trim();
    if (!trimmed) {
      throw new Error('Feedback note cannot be empty.');
    }

    const index = this.leads.findIndex((l) => l.id === leadId);
    if (index === -1) {
      throw new Error('Lead not found');
    }

    const existing = this.leads[index];
    const now = new Date().toISOString();

    const updatedLead: CustomerLead = {
      ...existing,
      updatedAt: now,
      adminFeedback: [
        {
          id: `af_${Date.now()}`,
          message: trimmed,
          createdAt: now,
          adminName: 'Operations Admin',
          isRead: false,
        },
        ...(existing.adminFeedback || []),
      ],
      activities: [
        {
          id: `lact_${Date.now()}`,
          title: 'Admin Feedback Added',
          note: trimmed,
          timestamp: now,
          actorName: 'Operations Admin',
        },
        ...existing.activities,
      ],
    };

    this.leads[index] = updatedLead;
    return {
      ...updatedLead,
      activities: [...updatedLead.activities],
      adminFeedback: updatedLead.adminFeedback ? [...updatedLead.adminFeedback] : [],
    };
  }

  async getSalespersons(): Promise<Salesperson[]> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    return this.salespersons.map((sp) => {
      const spLeads = this.leads.filter((l) => l.salespersonId === sp.id);
      const converted = spLeads.filter((l) => l.status === 'CONVERTED').length;
      const active = spLeads.filter(
        (l) => !['CONVERTED', 'LOST', 'REJECTED'].includes(l.status)
      ).length;
      return {
        ...sp,
        activeLeadsCount: active,
        convertedLeadsCount: converted,
        totalLeadsCount: spLeads.length,
      };
    });
  }

  async getSalespersonById(salespersonId: string): Promise<{
    salesperson: Salesperson;
    leads: CustomerLead[];
  }> {
    await this.simulateLatency(180);
    await this.requireAuthenticatedAdmin();
    const all = await this.getSalespersons();
    const salesperson = all.find((s) => s.id === salespersonId);
    if (!salesperson) {
      throw new Error('Salesperson not found');
    }

    const leads = this.leads
      .filter((l) => l.salespersonId === salespersonId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return { salesperson, leads };
  }

  async getReports(period: ReportPeriod): Promise<AdminReportsData> {
    await this.simulateLatency();
    await this.requireAuthenticatedAdmin();
    this.recalculateTechnicianLoads();

    const total = this.tickets.length || 1;
    const statusOrder: TicketStatus[] = [
      'RAISED',
      'ASSIGNED',
      'IN_PROGRESS',
      'AWAITING_ADMIN_REVIEW',
      'RESOLVED',
      'CLOSED',
    ];

    const ticketStatusBreakdown = statusOrder.map((status) => {
      const count = this.tickets.filter((t) => t.status === status).length;
      return {
        status,
        label: getTicketStatusLabel(status),
        count,
        percentage: Math.round((count / total) * 100),
      };
    });

    const categories: TicketCategory[] = [
      'INVERTER_FAULT',
      'GENERATION_DROP',
      'ROUTINE_MAINTENANCE',
      'WIRING_ELECTRICAL',
      'PANEL_DAMAGE',
      'PHYSICAL_STRUCTURE',
      'OTHER',
    ];

    const ticketCategoryBreakdown = categories
      .map((category) => ({
        category,
        label: getTicketCategoryLabel(category),
        count: this.tickets.filter((t) => t.category === category).length,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    const periodMultiplier = period === 'TODAY' ? 1 : period === '7D' ? 3 : 8;
    const periodLabel =
      period === 'TODAY' ? 'Today' : period === '7D' ? 'Last 7 Days' : 'Last 30 Days';

    const dailyServiceReports =
      period === 'TODAY'
        ? [{ dateLabel: 'Today', raised: 3, resolved: 1, siteVisits: 2 }]
        : period === '7D'
          ? [
              { dateLabel: 'Today', raised: 3, resolved: 1, siteVisits: 2 },
              { dateLabel: 'Yesterday', raised: 2, resolved: 3, siteVisits: 4 },
              { dateLabel: '2 days ago', raised: 4, resolved: 3, siteVisits: 3 },
              { dateLabel: '3 days ago', raised: 1, resolved: 2, siteVisits: 2 },
            ]
          : [
              { dateLabel: 'Week 4 (Current)', raised: 10, resolved: 9, siteVisits: 11 },
              { dateLabel: 'Week 3', raised: 14, resolved: 13, siteVisits: 15 },
              { dateLabel: 'Week 2', raised: 11, resolved: 11, siteVisits: 12 },
              { dateLabel: 'Week 1', raised: 9, resolved: 8, siteVisits: 10 },
            ];

    const technicianPerformance = this.technicians
      .map((t) => ({
        id: t.id,
        name: t.name,
        zone: t.serviceZone,
        completed:
          period === 'TODAY'
            ? Math.max(0, Math.round(t.completedJobsCount / 25))
            : period === '7D'
              ? Math.max(2, Math.round(t.completedJobsCount / 6))
              : t.completedJobsCount,
        active: t.activeTicketsCount,
        rating: t.rating || 4.7,
        avgHours: t.avgResolutionHours,
      }))
      .sort((a, b) => b.completed - a.completed);

    const leadStatuses: { status: LeadStatus; label: string }[] = [
      { status: 'NEW', label: 'New' },
      { status: 'CONTACTED', label: 'Contacted' },
      { status: 'FOLLOW_UP', label: 'Follow-Up' },
      { status: 'QUALIFIED', label: 'Qualified' },
      { status: 'SITE_SURVEY', label: 'Site Survey' },
      { status: 'QUOTED', label: 'Quoted' },
      { status: 'CONVERTED', label: 'Converted' },
      { status: 'LOST', label: 'Lost' },
      { status: 'REJECTED', label: 'Rejected' },
    ];

    const convertedLeads = this.leads.filter((l) => l.status === 'CONVERTED').length;
    const totalLeads = this.leads.length || 1;
    const pipelineValueInr = this.leads
      .filter((l) => !['CONVERTED', 'LOST', 'REJECTED'].includes(l.status))
      .reduce((sum, l) => sum + l.estimatedValueInr, 0);
    const convertedValueInr = this.leads
      .filter((l) => l.status === 'CONVERTED')
      .reduce((sum, l) => sum + l.estimatedValueInr, 0);

    const resolvedTotal = this.tickets.filter(
      (t) => t.status === 'RESOLVED' || t.status === 'CLOSED'
    ).length;

    return {
      period,
      periodLabel,
      dailyServiceReports,
      ticketStatusBreakdown,
      ticketCategoryBreakdown,
      technicianPerformance,
      salesSummary: {
        totalLeads: this.leads.length,
        convertedLeads,
        conversionRatePct: Math.round((convertedLeads / totalLeads) * 100),
        pipelineValueInr,
        convertedValueInr,
        byStatus: leadStatuses.map((item) => ({
          ...item,
          count: this.leads.filter((l) => l.status === item.status).length,
        })),
      },
      operationalStats: {
        totalTicketsHandled:
          period === 'TODAY' ? 4 : Math.max(this.tickets.length, 4 * periodMultiplier),
        resolvedTickets:
          period === 'TODAY' ? 2 : Math.max(resolvedTotal, 2 * periodMultiplier),
        avgResolutionHours: period === 'TODAY' ? 3.6 : period === '7D' ? 4.1 : 4.3,
        firstVisitFixRatePct: period === 'TODAY' ? 88 : 86,
        customerSatisfactionAvg: 4.8,
        slaCompliancePct: period === 'TODAY' ? 95 : 94,
      },
    };
  }
}

export const adminService = new AdminService();
