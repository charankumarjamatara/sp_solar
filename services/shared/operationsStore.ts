import {
  AdminCustomer,
  AdminTechnician,
  AdminTicket,
  CustomerLead,
  DailyWorkReport,
  Salesperson,
} from '../../types/admin';
import { TechnicianDailyReport } from '../../types/technician';
import {
  INITIAL_ADMIN_CUSTOMERS,
  INITIAL_ADMIN_TECHNICIANS,
  INITIAL_ADMIN_TICKETS,
  INITIAL_CUSTOMER_LEADS,
  INITIAL_DAILY_WORK_REPORTS,
  INITIAL_SALESPERSONS,
} from '../admin/mockAdminData';
import { INITIAL_TECHNICIAN_DAILY_REPORTS } from '../technician/mockTechnicianData';

/**
 * Shared In-Memory Operations Store
 *
 * Keeps Customer, Admin, Technician, and Salesperson views synchronized over a
 * single ticket, technician, customer, report, and lead data model during the
 * Phase 1–4 frontend demonstration phase.
 * Mutations remain strictly in-memory for the active session.
 */
class OperationsStore {
  tickets: AdminTicket[] = INITIAL_ADMIN_TICKETS.map((t) => ({
    ...t,
    images: [...t.images],
    updates: t.updates ? [...t.updates] : [],
  }));
  technicians: AdminTechnician[] = INITIAL_ADMIN_TECHNICIANS.map((t) => ({ ...t }));
  workReports: DailyWorkReport[] = INITIAL_DAILY_WORK_REPORTS.map((r) => ({
    ...r,
    attachments: r.attachments ? [...r.attachments] : [],
  }));
  technicianDailyReports: TechnicianDailyReport[] =
    INITIAL_TECHNICIAN_DAILY_REPORTS.map((r) => ({
      ...r,
      ticketIds: [...r.ticketIds],
      ticketNumbers: [...r.ticketNumbers],
      attachments: r.attachments ? [...r.attachments] : [],
    }));
  customers: AdminCustomer[] = INITIAL_ADMIN_CUSTOMERS.map((c) => ({ ...c }));
  leads: CustomerLead[] = INITIAL_CUSTOMER_LEADS.map((l) => ({
    ...l,
    activities: [...l.activities],
    adminFeedback: l.adminFeedback ? [...l.adminFeedback] : [],
  }));
  salespersons: Salesperson[] = INITIAL_SALESPERSONS.map((s) => ({ ...s }));

  recalculateTechnicianLoads(): void {
    this.technicians = this.technicians.map((tech) => {
      const activeCount = this.tickets.filter(
        (t) =>
          t.technician?.id === tech.id &&
          (t.status === 'ASSIGNED' ||
            t.status === 'IN_PROGRESS' ||
            t.status === 'AWAITING_ADMIN_REVIEW')
      ).length;
      return {
        ...tech,
        activeTicketsCount: activeCount,
      };
    });
  }

  recalculateCustomerCounts(): void {
    this.customers = this.customers.map((customer) => {
      const customerTickets = this.tickets.filter((t) => t.customerId === customer.id);
      const openCount = customerTickets.filter((t) =>
        ['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_ADMIN_REVIEW'].includes(t.status)
      ).length;
      const latest = [...customerTickets].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )[0];
      return {
        ...customer,
        totalTickets: customerTickets.length,
        openTicketsCount: openCount,
        lastServiceDate: latest?.updatedAt || customer.lastServiceDate,
      };
    });
  }
}

export const operationsStore = new OperationsStore();
