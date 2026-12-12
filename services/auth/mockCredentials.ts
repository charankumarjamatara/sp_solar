import {
  AdminProfile,
  Customer,
  SalespersonProfile,
  TechnicianProfile,
  UserRole,
} from '../../types';

/**
 * Demonstration Credentials Fixture (Frontend Demonstration / Client-Approval Phase)
 *
 * NOTE: These accounts are mock fixtures for frontend demonstration only.
 * When backend authentication is developed, this mock implementation will be
 * replaced with the live SP Solar authentication API.
 */
export interface DemoUserAccount {
  username: string;
  password: string;
  role: UserRole;
  customer?: Customer;
  adminUser?: AdminProfile;
  technicianUser?: TechnicianProfile;
  salespersonUser?: SalespersonProfile;
}

export const DEMO_USER_ACCOUNTS: DemoUserAccount[] = [
  {
    username: 'spsolar',
    password: 'Password@123',
    role: 'CUSTOMER',
    customer: {
      id: 'cus_demo_001',
      name: 'Sunita Sharma',
      email: 'sunita.sharma@spsolar.com',
      phoneNumber: '+91 98765 43210',
      address: {
        street: 'Flat 402, Green Meadows',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560102',
        country: 'India',
      },
      createdAt: '2026-01-15T10:00:00.000Z',
    },
  },
  {
    username: 'customer',
    password: 'Solar@2026',
    role: 'CUSTOMER',
    customer: {
      id: 'cus_demo_002',
      name: 'Arun Kumar',
      email: 'arun.kumar@spsolar.com',
      phoneNumber: '+91 98123 45678',
      address: {
        street: '123 Sunbeam Ave',
        city: 'Solarville',
        state: 'CA',
        postalCode: '90210',
        country: 'USA',
      },
      createdAt: '2026-02-01T10:00:00.000Z',
    },
  },
  {
    username: 'admin',
    password: 'Admin@2026',
    role: 'ADMIN',
    adminUser: {
      id: 'adm_demo_001',
      name: 'Vikram Nair',
      email: 'vikram.nair@spsolar.com',
      phoneNumber: '+91 99001 11223',
      title: 'Operations Administrator',
      department: 'Field Service & Dispatch',
    },
  },
  {
    username: 'technician',
    password: 'Tech@2026',
    role: 'TECHNICIAN',
    technicianUser: {
      id: 'tech_1',
      name: 'Arun Kumar',
      phoneNumber: '+91 98765 43210',
      email: 'arun.kumar@spsolar.com',
      rating: 4.9,
      specialization: 'Solar Inverter & HV Electrical Specialist',
      availability: 'ON_SITE',
      serviceZone: 'South Bengaluru (HSR / Koramangala)',
      maxCapacity: 4,
      completedJobsCount: 48,
      avgResolutionHours: 3.8,
      joinedAt: '2024-06-15T00:00:00.000Z',
    },
  },
  {
    username: 'tech2',
    password: 'Tech@2026',
    role: 'TECHNICIAN',
    technicianUser: {
      id: 'tech_2',
      name: 'Ramesh Patel',
      phoneNumber: '+91 98123 45678',
      email: 'ramesh.patel@spsolar.com',
      rating: 4.8,
      specialization: 'IoT Telemetry & Inverter Diagnostics',
      availability: 'AVAILABLE',
      serviceZone: 'East Bengaluru (Indiranagar / Whitefield)',
      maxCapacity: 4,
      completedJobsCount: 39,
      avgResolutionHours: 4.2,
      joinedAt: '2024-09-01T00:00:00.000Z',
    },
  },
  {
    username: 'salesperson',
    password: 'Sales@2026',
    role: 'SALESPERSON',
    salespersonUser: {
      id: 'sp_1',
      name: 'Priya Deshmukh',
      phoneNumber: '+91 98452 77103',
      email: 'priya.deshmukh@spsolar.com',
      territory: 'South & East Bengaluru',
      activeLeadsCount: 3,
      convertedLeadsCount: 5,
      totalLeadsCount: 9,
      monthlyRevenueInr: 1850000,
      monthlyTargetInr: 2200000,
      joinedAt: '2024-05-01T00:00:00.000Z',
      accountStatus: 'ACTIVE',
    },
  },
  {
    username: 'sales2',
    password: 'Sales@2026',
    role: 'SALESPERSON',
    salespersonUser: {
      id: 'sp_2',
      name: 'Rohan Malhotra',
      phoneNumber: '+91 99805 44219',
      email: 'rohan.malhotra@spsolar.com',
      territory: 'North Bengaluru & Industrial',
      activeLeadsCount: 2,
      convertedLeadsCount: 4,
      totalLeadsCount: 7,
      monthlyRevenueInr: 2450000,
      monthlyTargetInr: 2500000,
      joinedAt: '2024-08-12T00:00:00.000Z',
      accountStatus: 'ACTIVE',
    },
  },
];

