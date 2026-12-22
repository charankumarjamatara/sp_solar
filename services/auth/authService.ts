import { apiClient } from '../api/client';
import { secureStorage } from '../storage/secureStorage';
import { APP_CONFIG, env } from '../../config';
import { AUTH_ROLE_MAP, isValidUserRole } from '../../constants/authRoles';
import {
  AdminProfile,
  AuthSession,
  Customer,
  LoginCredentials,
  MobileUserRole,
  SalespersonProfile,
  TechnicianProfile,
  UserRole,
} from '../../types';
import { DEMO_USER_ACCOUNTS } from './mockCredentials';

const SESSION_DURATION_SECONDS = 86400; // 24 hours for demonstration session persistence

export interface RestoredAuthSession {
  token: string;
  role: MobileUserRole;
  customer: Customer | null;
  technicianUser: TechnicianProfile | null;
  salespersonUser: SalespersonProfile | null;
}

const isValidProfileEntity = (
  value: unknown
): value is { id: string; name: string } => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.trim().length > 0 &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0
  );
};

class AuthService {
  /**
   * Authenticate user with username and password and verify against expectedRole if provided.
   * Mock implementation for client-approval/frontend phase.
   * Easily swapped with real API endpoint apiClient.post('/auth/login', credentials)
   * once backend is provisioned.
   */
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const trimmedUsername = (credentials.username || '').trim().toLowerCase();
    const password = credentials.password || '';

    if (!trimmedUsername || !password) {
      throw new Error('Username and password are required.');
    }

    // Simulate network delay for realistic UI transition
    await new Promise((resolve) => setTimeout(resolve, 450));

    // Match against demonstration accounts fixture
    const matched = DEMO_USER_ACCOUNTS.find(
      (acc) =>
        acc.username.toLowerCase() === trimmedUsername && acc.password === password
    );

    if (!matched) {
      throw new Error(
        'Invalid username or password. Please verify your credentials and try again.'
      );
    }

    // Admin portal is no longer part of the mobile app (planned as separate web application).
    if (!isValidUserRole(matched.role)) {
      throw new Error(
        'This account type is not supported in the mobile application.'
      );
    }

    // Critical Role Verification: Do not trust the UI-selected role blindly.
    if (credentials.expectedRole && matched.role !== credentials.expectedRole) {
      const expectedLabel = isValidUserRole(credentials.expectedRole)
        ? AUTH_ROLE_MAP[credentials.expectedRole].loginTitle
        : credentials.expectedRole;
      throw new Error(
        `These credentials are not authorized for ${expectedLabel}. Please return to role selection and choose the matching account type.`
      );
    }

    const matchedProfile =
      matched.role === 'CUSTOMER'
        ? matched.customer
        : matched.role === 'TECHNICIAN'
          ? matched.technicianUser
          : matched.salespersonUser;

    if (!isValidProfileEntity(matchedProfile)) {
      throw new Error(
        'Account profile data is incomplete. Please contact support.'
      );
    }

    const expiresAt = Date.now() + SESSION_DURATION_SECONDS * 1000;
    const session: AuthSession = {
      accessToken: `mock-jwt-token-${Date.now()}-${matchedProfile.id}`,
      refreshToken: `mock-refresh-token-${Date.now()}`,
      expiresIn: SESSION_DURATION_SECONDS,
      role: matched.role,
      customer: matched.role === 'CUSTOMER' ? (matched.customer ?? null) : null,
      adminUser: null,
      technicianUser:
        matched.role === 'TECHNICIAN' ? (matched.technicianUser ?? null) : null,
      salespersonUser:
        matched.role === 'SALESPERSON'
          ? (matched.salespersonUser ?? null)
          : null,
    };

    if (!session.accessToken) {
      throw new Error('Failed to create session token. Please try again.');
    }

    // Persist atomically: clear any previous account keys first and roll back on failure
    // so switching accounts can never reuse stale data or leave a partial session.
    try {
      await this.clearLocalSession();

      await secureStorage.setItem(
        APP_CONFIG.storageKeys.authToken,
        session.accessToken
      );
      if (session.refreshToken) {
        await secureStorage.setItem(
          APP_CONFIG.storageKeys.refreshToken,
          session.refreshToken
        );
      }
      await secureStorage.setItem(APP_CONFIG.storageKeys.userRole, session.role);
      await secureStorage.setItem(
        APP_CONFIG.storageKeys.sessionExpiresAt,
        String(expiresAt)
      );

      if (session.customer) {
        await secureStorage.setItem(
          APP_CONFIG.storageKeys.userSession,
          JSON.stringify(session.customer)
        );
      } else if (session.technicianUser) {
        await secureStorage.setItem(
          APP_CONFIG.storageKeys.technicianSession,
          JSON.stringify(session.technicianUser)
        );
      } else if (session.salespersonUser) {
        await secureStorage.setItem(
          APP_CONFIG.storageKeys.salespersonSession,
          JSON.stringify(session.salespersonUser)
        );
      }
    } catch (storageError) {
      await this.clearLocalSession();
      throw new Error(
        storageError instanceof Error
          ? `Unable to save login session: ${storageError.message}`
          : 'Unable to save login session. Please try again.'
      );
    }

    return session;
  }

  /**
   * Restore and strictly validate any persisted mobile session.
   * Clears expired, corrupted, incomplete, or unsupported (e.g. legacy ADMIN) sessions.
   */
  async restoreSession(): Promise<RestoredAuthSession | null> {
    const [
      storedToken,
      storedRole,
      isExpired,
      cachedCustomer,
      cachedTechnician,
      cachedSalesperson,
    ] = await Promise.all([
      this.getStoredToken(),
      this.getStoredRole(),
      this.isSessionExpired(),
      this.getCachedCustomer(),
      this.getCachedTechnicianUser(),
      this.getCachedSalespersonUser(),
    ]);

    if (!storedToken || !storedToken.trim()) {
      // Clean up any orphaned profile/role keys if token is absent
      if (storedRole || cachedCustomer || cachedTechnician || cachedSalesperson) {
        await this.clearLocalSession();
      }
      return null;
    }

    if (isExpired || !isValidUserRole(storedRole)) {
      await this.clearLocalSession();
      return null;
    }

    if (storedRole === 'CUSTOMER' && isValidProfileEntity(cachedCustomer)) {
      if (cachedTechnician || cachedSalesperson) {
        await Promise.all([
          secureStorage.removeItem(APP_CONFIG.storageKeys.technicianSession),
          secureStorage.removeItem(APP_CONFIG.storageKeys.salespersonSession),
        ]);
      }
      return {
        token: storedToken,
        role: 'CUSTOMER',
        customer: cachedCustomer,
        technicianUser: null,
        salespersonUser: null,
      };
    }

    if (storedRole === 'TECHNICIAN' && isValidProfileEntity(cachedTechnician)) {
      if (cachedCustomer || cachedSalesperson) {
        await Promise.all([
          secureStorage.removeItem(APP_CONFIG.storageKeys.userSession),
          secureStorage.removeItem(APP_CONFIG.storageKeys.salespersonSession),
        ]);
      }
      return {
        token: storedToken,
        role: 'TECHNICIAN',
        customer: null,
        technicianUser: cachedTechnician,
        salespersonUser: null,
      };
    }

    if (storedRole === 'SALESPERSON' && isValidProfileEntity(cachedSalesperson)) {
      if (cachedCustomer || cachedTechnician) {
        await Promise.all([
          secureStorage.removeItem(APP_CONFIG.storageKeys.userSession),
          secureStorage.removeItem(APP_CONFIG.storageKeys.technicianSession),
        ]);
      }
      return {
        token: storedToken,
        role: 'SALESPERSON',
        customer: null,
        technicianUser: null,
        salespersonUser: cachedSalesperson,
      };
    }

    // Mismatched or incomplete session -> clear safely
    await this.clearLocalSession();
    return null;
  }

  /**
   * Retrieve current authenticated customer profile
   */
  async getCurrentCustomer(): Promise<Customer> {
    const cached = await this.getCachedCustomer();
    if (cached) return cached;
    // Fallback default
    return {
      id: 'cus_mock_999',
      name: 'Sunita Sharma',
      email: 'sunita.sharma@example.com',
      phoneNumber: '+91 98765 43210',
      address: {
        street: 'Flat 402, Green Meadows',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560102',
        country: 'India',
      },
      createdAt: '2026-01-15T10:00:00.000Z',
    };
  }

  /**
   * Update customer profile information
   */
  async updateProfile(updates: Partial<Customer>): Promise<Customer> {
    await new Promise(resolve => setTimeout(resolve, 600));
    const current = await this.getCurrentCustomer();
    const updatedCustomer: Customer = {
      ...current,
      ...updates,
      address: {
        ...current.address,
        ...(updates.address || {}),
      },
    };

    await secureStorage.setItem(
      APP_CONFIG.storageKeys.userSession,
      JSON.stringify(updatedCustomer)
    );

    return updatedCustomer;
  }

  /**
   * Refresh the access token using stored refresh token
   */
  async refreshSession(): Promise<AuthSession> {
    const refreshToken = await secureStorage.getItem(APP_CONFIG.storageKeys.refreshToken);
    const response = await apiClient.post<AuthSession>(
      '/auth/refresh',
      { refreshToken },
      { requiresAuth: false }
    );
    if (response.data.accessToken) {
      await secureStorage.setItem(
        APP_CONFIG.storageKeys.authToken,
        response.data.accessToken
      );
    }
    return response.data;
  }

  /**
   * Clear all local authentication session keys (used on logout and invalid/expired session cleanup)
   */
  async clearLocalSession(): Promise<void> {
    await secureStorage.clearAll([
      APP_CONFIG.storageKeys.authToken,
      APP_CONFIG.storageKeys.refreshToken,
      APP_CONFIG.storageKeys.userSession,
      APP_CONFIG.storageKeys.userRole,
      APP_CONFIG.storageKeys.adminSession,
      APP_CONFIG.storageKeys.technicianSession,
      APP_CONFIG.storageKeys.salespersonSession,
      APP_CONFIG.storageKeys.sessionExpiresAt,
    ]);
  }

  /**
   * Log out user and clear stored session tokens
   */
  async logout(): Promise<void> {
    try {
      if (!env.useMockApi) {
        await apiClient.post('/auth/logout');
      }
    } catch {
      // Continue clearing local storage even if API call fails
    } finally {
      await this.clearLocalSession();
    }
  }

  /**
   * Check if stored session has expired.
   * Missing or invalid expiry values are treated as expired so incomplete sessions are cleared.
   */
  async isSessionExpired(): Promise<boolean> {
    const raw = await secureStorage.getItem(APP_CONFIG.storageKeys.sessionExpiresAt);
    if (!raw) return true;
    const expiresAt = Number(raw);
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return true;
    return Date.now() > expiresAt;
  }

  /**
   * Check if user has a valid stored token
   */
  async getStoredToken(): Promise<string | null> {
    return secureStorage.getItem(APP_CONFIG.storageKeys.authToken);
  }

  /**
   * Get stored user role (only valid mobile roles are returned)
   */
  async getStoredRole(): Promise<UserRole | null> {
    const role = await secureStorage.getItem(APP_CONFIG.storageKeys.userRole);
    if (role === 'CUSTOMER' || role === 'ADMIN' || role === 'TECHNICIAN' || role === 'SALESPERSON') {
      return role;
    }
    return null;
  }

  /**
   * Get cached customer data from secure store
   */
  async getCachedCustomer(): Promise<Customer | null> {
    const data = await secureStorage.getItem(APP_CONFIG.storageKeys.userSession);
    if (!data) return null;
    try {
      const parsed: unknown = JSON.parse(data);
      return isValidProfileEntity(parsed) ? (parsed as Customer) : null;
    } catch {
      return null;
    }
  }

  /**
   * Get cached admin profile from secure store
   */
  async getCachedAdminUser(): Promise<AdminProfile | null> {
    const data = await secureStorage.getItem(APP_CONFIG.storageKeys.adminSession);
    if (!data) return null;
    try {
      const parsed: unknown = JSON.parse(data);
      return isValidProfileEntity(parsed) ? (parsed as AdminProfile) : null;
    } catch {
      return null;
    }
  }

  /**
   * Get cached technician profile from secure store
   */
  async getCachedTechnicianUser(): Promise<TechnicianProfile | null> {
    const data = await secureStorage.getItem(APP_CONFIG.storageKeys.technicianSession);
    if (!data) return null;
    try {
      const parsed: unknown = JSON.parse(data);
      return isValidProfileEntity(parsed) ? (parsed as TechnicianProfile) : null;
    } catch {
      return null;
    }
  }

  /**
   * Get cached salesperson profile from secure store
   */
  async getCachedSalespersonUser(): Promise<SalespersonProfile | null> {
    const data = await secureStorage.getItem(APP_CONFIG.storageKeys.salespersonSession);
    if (!data) return null;
    try {
      const parsed: unknown = JSON.parse(data);
      return isValidProfileEntity(parsed) ? (parsed as SalespersonProfile) : null;
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
