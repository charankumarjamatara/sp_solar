import { Customer } from './customer';
import { SalespersonProfile } from './salesperson';
import { TechnicianProfile } from './technician';

/**
 * Supported application user roles across the unified SP Solar Solutions mobile app.
 */
export type UserRole = 'CUSTOMER' | 'ADMIN' | 'TECHNICIAN' | 'SALESPERSON';

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  title: string;
  department?: string;
  avatarUrl?: string;
}

/**
 * Authentication and Session Types
 */

export interface LoginCredentials {
  username: string;
  password: string;
  expectedRole?: UserRole;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  role: UserRole;
  customer: Customer | null;
  adminUser?: AdminProfile | null;
  technicianUser?: TechnicianProfile | null;
  salespersonUser?: SalespersonProfile | null;
}

export interface AuthState {
  role: UserRole | null;
  customer: Customer | null;
  adminUser: AdminProfile | null;
  technicianUser: TechnicianProfile | null;
  salespersonUser: SalespersonProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
