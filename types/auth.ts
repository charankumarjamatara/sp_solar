import { Customer } from './customer';
import { SalespersonProfile } from './salesperson';
import { TechnicianProfile } from './technician';

/**
 * Supported mobile application user roles (Admin portal is now web-only).
 */
export type MobileUserRole = 'CUSTOMER' | 'TECHNICIAN' | 'SALESPERSON';

/**
 * Shared operational role union kept compatible with preserved services
 * (including future separate Admin web application integration).
 */
export type UserRole = MobileUserRole | 'ADMIN';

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
