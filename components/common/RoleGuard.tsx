import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { UserRole } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { LoadingView } from '../ui/LoadingState';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const getDefaultRouteForRole = (role: UserRole | null): string => {
  switch (role) {
    case 'ADMIN':
      return '/(admin)';
    case 'TECHNICIAN':
      return '/(technician)';
    case 'SALESPERSON':
      return '/(salesperson)';
    case 'CUSTOMER':
    default:
      return '/(customer)';
  }
};

/**
 * Role-based route protection wrapper.
 * Ensures unauthenticated sessions return to login and prevents cross-role route access.
 */
export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const router = useRouter();
  const { isAuthenticated, isLoading, role } = useAuth();

  const isAuthorized = Boolean(isAuthenticated && role && allowedRoles.includes(role));

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace('/(auth)/select-role' as any);
      return;
    }

    if (role && !allowedRoles.includes(role)) {
      router.replace(getDefaultRouteForRole(role) as any);
    }
  }, [isLoading, isAuthenticated, role, allowedRoles, router]);

  if (isLoading || !isAuthorized) {
    return <LoadingView message="Verifying workspace access..." color="navy" />;
  }

  return <>{children}</>;
};
