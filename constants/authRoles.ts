import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '../types/auth';

export interface RoleOptionConfig {
  role: UserRole;
  label: string;
  loginTitle: string;
  cardDescription: string;
  loginSubtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const AUTH_ROLE_OPTIONS: RoleOptionConfig[] = [
  {
    role: 'CUSTOMER',
    label: 'Customer',
    loginTitle: 'Customer Login',
    cardDescription: 'Access your solar service and support.',
    loginSubtitle: 'Sign in to access your solar system and service tickets.',
    icon: 'person-outline',
  },
  {
    role: 'ADMIN',
    label: 'Admin',
    loginTitle: 'Admin Login',
    cardDescription: 'Manage operations and service activities.',
    loginSubtitle: 'Sign in to oversee tickets, technicians, customers, and leads.',
    icon: 'shield-checkmark-outline',
  },
  {
    role: 'TECHNICIAN',
    label: 'Technician',
    loginTitle: 'Technician Login',
    cardDescription: 'Manage assigned jobs and repair activities.',
    loginSubtitle: 'Sign in to view assigned jobs, photos, and daily reports.',
    icon: 'construct-outline',
  },
  {
    role: 'SALESPERSON',
    label: 'Salesperson',
    loginTitle: 'Salesperson Login',
    cardDescription: 'Manage customer leads and follow-ups.',
    loginSubtitle: 'Sign in to submit solar leads and track follow-ups.',
    icon: 'trending-up-outline',
  },
];

export const AUTH_ROLE_MAP: Record<UserRole, RoleOptionConfig> = {
  CUSTOMER: AUTH_ROLE_OPTIONS[0],
  ADMIN: AUTH_ROLE_OPTIONS[1],
  TECHNICIAN: AUTH_ROLE_OPTIONS[2],
  SALESPERSON: AUTH_ROLE_OPTIONS[3],
};

export const isValidUserRole = (value: unknown): value is UserRole =>
  value === 'CUSTOMER' ||
  value === 'ADMIN' ||
  value === 'TECHNICIAN' ||
  value === 'SALESPERSON';
