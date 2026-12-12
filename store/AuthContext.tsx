import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  AdminProfile,
  AuthSession,
  Customer,
  LoginCredentials,
  SalespersonProfile,
  TechnicianProfile,
  UserRole,
} from '../types';
import { authService } from '../services/auth/authService';

interface AuthContextType {
  role: UserRole | null;
  customer: Customer | null;
  adminUser: AdminProfile | null;
  technicianUser: TechnicianProfile | null;
  salespersonUser: SalespersonProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  logout: () => Promise<void>;
  updateCustomerProfile: (updates: Partial<Customer>) => Promise<Customer>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null);
  const [technicianUser, setTechnicianUser] = useState<TechnicianProfile | null>(null);
  const [salespersonUser, setSalespersonUser] = useState<SalespersonProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize and restore session from secure store
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const [
          storedToken,
          storedRole,
          isExpired,
          cachedCustomer,
          cachedAdmin,
          cachedTechnician,
          cachedSalesperson,
        ] = await Promise.all([
          authService.getStoredToken(),
          authService.getStoredRole(),
          authService.isSessionExpired(),
          authService.getCachedCustomer(),
          authService.getCachedAdminUser(),
          authService.getCachedTechnicianUser(),
          authService.getCachedSalespersonUser(),
        ]);

        if (isMounted && storedToken) {
          if (isExpired) {
            await authService.clearLocalSession();
          } else {
            const resolvedRole: UserRole | null =
              storedRole ||
              (cachedCustomer
                ? 'CUSTOMER'
                : cachedAdmin
                  ? 'ADMIN'
                  : cachedTechnician
                    ? 'TECHNICIAN'
                    : cachedSalesperson
                      ? 'SALESPERSON'
                      : null);

            if (resolvedRole === 'ADMIN' && cachedAdmin) {
              setToken(storedToken);
              setRole('ADMIN');
              setAdminUser(cachedAdmin);
            } else if (resolvedRole === 'TECHNICIAN' && cachedTechnician) {
              setToken(storedToken);
              setRole('TECHNICIAN');
              setTechnicianUser(cachedTechnician);
            } else if (resolvedRole === 'SALESPERSON' && cachedSalesperson) {
              setToken(storedToken);
              setRole('SALESPERSON');
              setSalespersonUser(cachedSalesperson);
            } else if (
              (resolvedRole === 'CUSTOMER' || !resolvedRole) &&
              cachedCustomer
            ) {
              setToken(storedToken);
              setRole('CUSTOMER');
              setCustomer(cachedCustomer);
            } else {
              // Invalid or mismatched cached session: clear it so user returns to role selection
              await authService.clearLocalSession();
            }
          }
        }
      } catch (error) {
        console.warn('[AuthProvider] Failed to restore auth session:', error);
        await authService.clearLocalSession();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials: LoginCredentials): Promise<AuthSession> => {
    setIsLoading(true);
    try {
      const session = await authService.login(credentials);
      setToken(session.accessToken);
      setRole(session.role);
      setCustomer(session.customer);
      setAdminUser(session.adminUser ?? null);
      setTechnicianUser(session.technicianUser ?? null);
      setSalespersonUser(session.salespersonUser ?? null);
      return session;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await authService.logout();
    } finally {
      setToken(null);
      setRole(null);
      setCustomer(null);
      setAdminUser(null);
      setTechnicianUser(null);
      setSalespersonUser(null);
      setIsLoading(false);
    }
  };

  const updateCustomerProfile = async (updates: Partial<Customer>): Promise<Customer> => {
    setIsLoading(true);
    try {
      const updated = await authService.updateProfile(updates);
      setCustomer(updated);
      return updated;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async (): Promise<void> => {
    try {
      const profile = await authService.getCurrentCustomer();
      setCustomer(profile);
    } catch (error) {
      console.warn('[AuthProvider] Failed to refresh profile:', error);
    }
  };

  const value = useMemo<AuthContextType>(
    () => ({
      role,
      customer,
      adminUser,
      technicianUser,
      salespersonUser,
      token,
      isAuthenticated: Boolean(
        token && (customer || adminUser || technicianUser || salespersonUser)
      ),
      isLoading,
      login,
      logout,
      updateCustomerProfile,
      refreshProfile,
    }),
    [role, customer, adminUser, technicianUser, salespersonUser, token, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};
