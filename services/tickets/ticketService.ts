import { apiClient } from '../api/client';
import {
  CreateTicketPayload,
  PaginatedResponse,
  Ticket,
  TicketCategory,
  TicketFilterOptions,
} from '../../types';
import { AdminCustomer, AdminTicket } from '../../types/admin';
import { getTicketCategoryLabel } from '../../utils/formatters';
import { authService } from '../auth/authService';
import { operationsStore } from '../shared/operationsStore';

export interface TicketSummaryStats {
  total: number;
  openCount: number;
  inProgressCount: number;
  resolvedCount: number;
  latestTicket?: Ticket | null;
}

export interface TicketCategoryItem {
  category: TicketCategory;
  label: string;
  description: string;
}

const resolveCustomerStoreId = (customerId?: string): string => {
  if (!customerId || customerId === 'cus_demo_001' || customerId === 'cus_current') {
    return 'cus_1';
  }
  return customerId;
};

const toCustomerTicket = (ticket: AdminTicket): Ticket => ({
  id: ticket.id,
  ticketNumber: ticket.ticketNumber,
  category: ticket.category,
  categoryLabel: ticket.categoryLabel,
  description: ticket.description,
  status: ticket.status,
  customerId: ticket.customerId,
  installationId: ticket.installationId,
  technician: ticket.technician ? { ...ticket.technician } : undefined,
  images: Array.isArray(ticket.images) ? [...ticket.images] : [],
  updates: Array.isArray(ticket.updates) ? [...ticket.updates] : [],
  resolution: ticket.resolution ? { ...ticket.resolution } : undefined,
  feedback: ticket.feedback ? { ...ticket.feedback } : undefined,
  createdAt: ticket.createdAt,
  updatedAt: ticket.updatedAt,
  assignedAt: ticket.assignedAt,
  inProgressAt: ticket.inProgressAt,
  resolvedAt: ticket.resolvedAt,
  closedAt: ticket.closedAt,
});

class TicketService {
  private cachedCustomerId: string | null = null;
  private ticketCache = new Map<string, Ticket>();

  private syncCacheCustomer(customerId: string): void {
    if (this.cachedCustomerId !== customerId) {
      this.ticketCache.clear();
      this.cachedCustomerId = customerId;
    }
  }

  private cacheTicket(customerId: string, ticket: Ticket): void {
    this.syncCacheCustomer(customerId);
    this.ticketCache.set(ticket.id.toLowerCase(), ticket);
    if (ticket.ticketNumber) {
      this.ticketCache.set(ticket.ticketNumber.toLowerCase(), ticket);
    }
  }

  /**
   * Synchronously read an already-authorized ticket from the in-memory session cache
   * so Ticket Details renders instantly when opened from Home, Tickets, or Alerts.
   * Ownership is always re-verified in the background by getTicketById().
   */
  getCachedTicket(ticketId: string): Ticket | null {
    if (!this.cachedCustomerId || !ticketId) return null;
    const normalized = ticketId.trim().replace(/^#/, '').toLowerCase();
    const cached = this.ticketCache.get(normalized);
    return cached
      ? {
          ...cached,
          images: [...cached.images],
          updates: cached.updates ? [...cached.updates] : [],
        }
      : null;
  }

  clearCache(): void {
    this.cachedCustomerId = null;
    this.ticketCache.clear();
  }

  private async requireAuthenticatedCustomer(): Promise<AdminCustomer> {
    const [role, cachedCustomer] = await Promise.all([
      authService.getStoredRole(),
      authService.getCachedCustomer(),
    ]);

    if (role !== 'CUSTOMER' || !cachedCustomer) {
      throw new Error('Unauthorized: Customer session required.');
    }

    const mappedId = resolveCustomerStoreId(cachedCustomer.id);
    const existing = operationsStore.customers.find((c) => c.id === mappedId);
    if (existing) {
      return existing;
    }

    const createdCustomer: AdminCustomer = {
      ...cachedCustomer,
      totalTickets: 0,
      openTicketsCount: 0,
      systemStatus: 'ACTIVE',
      totalCapacityKw: 5.0,
    };
    operationsStore.customers = [createdCustomer, ...operationsStore.customers];
    return createdCustomer;
  }

  /**
   * Fetch customer support tickets with optional status & category filters
   */
  async getTickets(
    filters?: TicketFilterOptions,
    page: number = 1,
    pageSize: number = 20
  ): Promise<PaginatedResponse<Ticket>> {
    await new Promise((resolve) => setTimeout(resolve, 220));

    const activeCustomer = await this.requireAuthenticatedCustomer();
    let filtered = operationsStore.tickets.filter(
      (t) => resolveCustomerStoreId(t.customerId) === activeCustomer.id
    );

    if (filters?.status && filters.status !== 'ALL') {
      filtered = filtered.filter((t) => t.status === filters.status);
    }

    filtered.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    const items = filtered.map(toCustomerTicket);
    this.syncCacheCustomer(activeCustomer.id);
    items.forEach((item) => this.cacheTicket(activeCustomer.id, item));
    return {
      items,
      total: items.length,
      page,
      pageSize,
      hasMore: false,
    };
  }

  /**
   * Fetch a single ticket by its unique identifier
   */
  async getTicketById(ticketId: string): Promise<Ticket> {
    const activeCustomer = await this.requireAuthenticatedCustomer();
    const cleanedId = (ticketId || '').trim();
    if (!cleanedId) {
      throw new Error('Invalid or missing service request ID.');
    }
    const normalized = cleanedId.replace(/^#/, '').toLowerCase();
    const ticket = operationsStore.tickets.find(
      (t) =>
        t.id.toLowerCase() === normalized ||
        t.ticketNumber.toLowerCase() === normalized
    );
    if (!ticket) throw new Error('Ticket not found');
    if (resolveCustomerStoreId(ticket.customerId) !== activeCustomer.id) {
      throw new Error('Access denied: You can only view your own service tickets.');
    }
    const mapped = toCustomerTicket(ticket);
    this.cacheTicket(activeCustomer.id, mapped);
    return mapped;
  }

  /**
   * Create and raise a new service/maintenance ticket
   */
  async createTicket(payload: CreateTicketPayload): Promise<Ticket> {
    await new Promise((resolve) => setTimeout(resolve, 260));

    const customer = await this.requireAuthenticatedCustomer();
    const now = new Date().toISOString();
    const maxNum = operationsStore.tickets.reduce((max, t) => {
      const m = t.ticketNumber.match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 1027);
    const nextNum = maxNum + 1;
    const categoryLabel =
      payload.categoryLabel?.trim() || getTicketCategoryLabel(payload.category);

    const newTicket: AdminTicket = {
      id: `tkt_${Date.now()}`,
      ticketNumber: `SP-${nextNum}`,
      category: payload.category,
      categoryLabel,
      description: payload.description,
      status: 'RAISED',
      priority: 'MEDIUM',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phoneNumber,
      customerEmail: customer.email,
      customerCity: `${customer.address.city}${customer.address.state ? `, ${customer.address.state}` : ''}`,
      installationId:
        payload.installationId || customer.primaryInstallation?.id || 'inst_1',
      installationName:
        customer.primaryInstallation?.systemName || 'Rooftop Solar PV System',
      installationCapacityKw:
        customer.primaryInstallation?.capacityKw || customer.totalCapacityKw || 5.0,
      images: (payload.imageUris || []).map((uri, index) => ({
        id: `img_${Date.now()}_${index}`,
        url: uri,
        stage: 'CUSTOMER_ISSUE',
        uploadedAt: now,
        uploadedBy: 'CUSTOMER',
      })),
      createdAt: now,
      updatedAt: now,
      updates: [
        {
          id: `upd_${Date.now()}`,
          title: 'Issue Raised',
          message:
            'Your service request has been registered and is queued for technician assignment.',
          timestamp: now,
        },
      ],
    };

    operationsStore.tickets = [newTicket, ...operationsStore.tickets];
    operationsStore.recalculateCustomerCounts();

    // Trigger ticket-created notification in shared notificationService
    try {
      const { notificationService } = require('../notifications/notificationService');
      notificationService.addNotification({
        customerId: customer.id,
        type: 'TICKET_CREATED',
        title: 'Service Request Registered',
        body: `Your service request #${newTicket.ticketNumber} for ${categoryLabel} has been submitted and queued for review.`,
        ticketId: newTicket.id,
        ticketNumber: newTicket.ticketNumber,
        category: 'TICKET',
      });
    } catch {
      // Gracefully continue if notification service is not reachable
    }

    return toCustomerTicket(newTicket);
  }

  /**
   * Fetch dashboard statistics for the customer's solar installation tickets
   */
  async getTicketSummaryStats(): Promise<TicketSummaryStats> {
    const response = await apiClient.get<TicketSummaryStats>('/tickets/summary-stats');
    return response.data;
  }

  /**
   * Fetch available issue categories
   */
  async getCategories(): Promise<TicketCategoryItem[]> {
    const response = await apiClient.get<TicketCategoryItem[]>('/tickets/categories');
    return response.data;
  }
}

export const ticketService = new TicketService();
