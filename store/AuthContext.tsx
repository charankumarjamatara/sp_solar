import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AuthSession,
  Customer,
  LoginCredentials,
  SalespersonProfile,
  TechnicianProfile,
  UserRole,
} from '../types';
import { isValidUserRole } from '../constants/authRoles';
import { authService } from '../services/auth/authService';
import { ticketService } from '../services/tickets/ticketService';

interface AuthContextType {
  role: UserRole | null;
  customer: Customer | null;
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
  const [technicianUser, setTechnicianUser] = useState<TechnicianProfile | null>(null);
  const [salespersonUser, setSalespersonUser] = useState<SalespersonProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  // isLoading strictly tracks initial startup session hydration so mutations
  // (login, logout, profile updates) do not tear down or bounce route guards.
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loginInFlightRef = useRef<Promise<AuthSession> | null>(null);
  const logoutInFlightRef = useRef<Promise<void> | null>(null);

  // Initialize and restore session from secure store
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const restored = await authService.restoreSession();
        if (!isMounted) return;

        if (restored) {
          if (restored.role !== 'CUSTOMER') {
            ticketService.clearCache();
          }
          setToken(restored.token);
          setRole(restored.role);
          setCustomer(restored.customer);
          setTechnicianUser(restored.technicianUser);
          setSalespersonUser(restored.salespersonUser);
        } else {
          ticketService.clearCache();
          setToken(null);
          setRole(null);
          setCustomer(null);
          setTechnicianUser(null);
          setSalespersonUser(null);
        }
      } catch (error) {
        console.warn('[AuthProvider] Failed to restore auth session:', error);
        await authService.clearLocalSession().catch(() => {});
        if (isMounted) {
          setToken(null);
          setRole(null);
          setCustomer(null);
          setTechnicianUser(null);
          setSalespersonUser(null);
        }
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

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthSession> => {
    if (loginInFlightRef.current) {
      return loginInFlightRef.current;
    }

    const promise = (async () => {
      const session = await authService.login(credentials);
      ticketService.clearCache();
      // Commit complete, role-isolated session state only after persistence succeeded
      setToken(session.accessToken);
      setRole(session.role);
      setCustomer(session.role === 'CUSTOMER' ? session.customer : null);
      setTechnicianUser(
        session.role === 'TECHNICIAN' ? (session.technicianUser ?? null) : null
      );
      setSalespersonUser(
        session.role === 'SALESPERSON' ? (session.salespersonUser ?? null) : null
      );
      return session;
    })();

    loginInFlightRef.current = promise;
    try {
      return await promise;
    } finally {
      if (loginInFlightRef.current === promise) {
        loginInFlightRef.current = null;
      }
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    if (logoutInFlightRef.current) {
      return logoutInFlightRef.current;
    }

    const promise = (async () => {
      try {
        await authService.logout();
      } finally {
        ticketService.clearCache();
        setToken(null);
        setRole(null);
        setCustomer(null);
        setTechnicianUser(null);
        setSalespersonUser(null);
      }
    })();

    logoutInFlightRef.current = promise;
    try {
      await promise;
    } finally {
      if (logoutInFlightRef.current === promise) {
        logoutInFlightRef.current = null;
      }
    }
  }, []);

  const updateCustomerProfile = useCallback(
    async (updates: Partial<Customer>): Promise<Customer> => {
      const updated = await authService.updateProfile(updates);
      setCustomer(updated);
      return updated;
    },
    []
  );

  const refreshProfile = useCallback(async (): Promise<void> => {
    try {
      const profile = await authService.getCurrentCustomer();
      setCustomer(profile);
    } catch (error) {
      console.warn('[AuthProvider] Failed to refresh profile:', error);
    }
  }, []);

  const isAuthenticated = Boolean(
    token &&
      isValidUserRole(role) &&
      ((role === 'CUSTOMER' && customer) ||
        (role === 'TECHNICIAN' && technicianUser) ||
        (role === 'SALESPERSON' && salespersonUser))
  );

  const value = useMemo<AuthContextType>(
    () => ({
      role,
      customer,
      technicianUser,
      salespersonUser,
      token,
      isAuthenticated,
      isLoading,
      login,
      logout,
      updateCustomerProfile,
      refreshProfile,
    }),
    [
      role,
      customer,
      technicianUser,
      salespersonUser,
      token,
      isAuthenticated,
      isLoading,
      login,
      logout,
      updateCustomerProfile,
      refreshProfile,
    ]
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
