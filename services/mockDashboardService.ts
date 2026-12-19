import { SolarInstallation } from '../types/solar';
import { Ticket } from '../types/ticket';
import { authService } from './auth/authService';
import { operationsStore } from './shared/operationsStore';

export interface SystemEnergyMetrics {
  usedAtHome: string;
  storedEnergy: string;
  exportedToGrid: string;
}

export interface DashboardData {
  installation: SolarInstallation | null;
  activeTicket: Ticket | null;
  recentTickets: Ticket[];
  energyOverview?: SystemEnergyMetrics;
}

const resolveCustomerStoreId = (customerId?: string): string => {
  if (!customerId || customerId === 'cus_demo_001' || customerId === 'cus_current') {
    return 'cus_1';
  }
  return customerId;
};

export const mockDashboardService = {
  async getDashboardData(): Promise<DashboardData> {
    await new Promise((resolve) => setTimeout(resolve, 250));

    const [role, cachedCustomer] = await Promise.all([
      authService.getStoredRole(),
      authService.getCachedCustomer(),
    ]);

    if (role !== 'CUSTOMER' || !cachedCustomer) {
      return {
        installation: null,
        activeTicket: null,
        recentTickets: [],
      };
    }

    const mappedId = resolveCustomerStoreId(cachedCustomer.id);
    const storeCustomer = operationsStore.customers.find((c) => c.id === mappedId);
    const installation =
      cachedCustomer.installations?.[0] || storeCustomer?.primaryInstallation || null;

    return {
      installation: installation ? { ...installation } : null,
      energyOverview: {
        usedAtHome: '12.6 kWh',
        storedEnergy: '3.9 kWh',
        exportedToGrid: '3.1 kWh',
      },
      activeTicket: null,
      recentTickets: [],
    };
  },
};
