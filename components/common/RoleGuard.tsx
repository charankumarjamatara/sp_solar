import React from 'react';
import { Redirect } from 'expo-router';
import { UserRole } from '../../types';
import { isValidUserRole } from '../../constants/authRoles';
import { useAuth } from '../../hooks/useAuth';
import { LoadingView } from '../ui/LoadingState';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const getDefaultRouteForRole = (role: UserRole | null): string => {
  switch (role) {
    case 'TECHNICIAN':
      return '/(technician)';
    case 'SALESPERSON':
      return '/(salesperson)';
    case 'CUSTOMER':
      return '/(customer)';
    default:
      return '/(auth)/select-role';
  }
};

/**
 * Role-based route protection wrapper.
 * Uses declarative Expo Router Redirects to avoid duplicate router.replace() races
 * on logout or cross-role navigation.
 */
export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return <LoadingView message="Verifying workspace access..." color="navy" />;
  }

  if (!isAuthenticated || !isValidUserRole(role)) {
    return <Redirect href={'/(auth)/select-role' as any} />;
  }

  if (!allowedRoles.includes(role)) {
    return <Redirect href={getDefaultRouteForRole(role) as any} />;
  }

  return <>{children}</>;
};
