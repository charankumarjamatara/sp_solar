import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { mockDashboardService } from '../../services/mockDashboardService';
import { CustomerAddress } from '../../types/customer';
import { SolarInstallation } from '../../types/solar';
import { formatCapacity, formatDate } from '../../utils/formatters';

interface ProfileRow {
  label: string;
  value: string;
  isBadge?: boolean;
}

const formatAddress = (addr?: Partial<CustomerAddress>): string => {
  if (!addr) return '';
  const line = [addr.street, addr.city, addr.state].filter(Boolean).join(', ');
  if (addr.postalCode) {
    return line ? `${line} ${addr.postalCode}` : addr.postalCode;
  }
  return line;
};

export default function CustomerProfileScreen() {
  const { customer, logout, isLoading: isAuthLoading } = useAuth();

  const [dashboardInstallation, setDashboardInstallation] =
    useState<SolarInstallation | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutLockRef = useRef(false);

  useEffect(() => {
    let active = true;
    mockDashboardService
      .getDashboardData()
      .then((res) => {
        if (active && res.installation) {
          setDashboardInstallation(res.installation);
        }
      })
      .catch(() => {
        // Omit unavailable dashboard installation gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmLogout = async () => {
    if (logoutLockRef.current || isLoggingOut) return;
    logoutLockRef.current = true;
    setIsLoggingOut(true);
    // Dismiss the native Modal before RoleGuard swaps out the portal navigator
    setShowLogoutConfirm(false);
    try {
      await logout();
      // RoleGuard handles the single declarative redirect to /(auth)/select-role
    } catch {
      logoutLockRef.current = false;
      setIsLoggingOut(false);
    }
  };

  const installation = customer?.installations?.[0] || dashboardInstallation;
  const displayName = customer?.name?.trim() || 'Customer';
  const customerId = customer?.id?.trim();

  const personalRows: ProfileRow[] = [];
  if (customer?.name?.trim()) {
    personalRows.push({ label: 'Customer Name', value: customer.name.trim() });
  }
  if (customerId) {
    personalRows.push({
      label: 'Customer ID',
      value: `#${customerId}`,
      isBadge: true,
    });
  }
  if (customer?.phoneNumber?.trim()) {
    personalRows.push({
      label: 'Phone Number',
      value: customer.phoneNumber.trim(),
    });
  }
  if (customer?.email?.trim()) {
    personalRows.push({ label: 'Email Address', value: customer.email.trim() });
  }

  const systemRows: ProfileRow[] = [];
  if (installation?.systemName?.trim()) {
    systemRows.push({
      label: 'System Type',
      value: installation.systemName.trim(),
    });
  }
  if (installation?.capacityKw && installation.capacityKw > 0) {
    systemRows.push({
      label: 'System Capacity',
      value: formatCapacity(installation.capacityKw),
    });
  }
  if (installation?.installationDate) {
    systemRows.push({
      label: 'Installation Date',
      value: formatDate(installation.installationDate),
    });
  }
  const formattedAddress = formatAddress(
    installation?.address || customer?.address
  );
  if (formattedAddress) {
    systemRows.push({
      label: 'Installation Address',
      value: formattedAddress,
    });
  }

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      contentContainerStyle={styles.contentContainer}
    >
      {/* 1. Profile Heading */}
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Profile</Text>
        <Text style={styles.screenSubtitle}>
          Your account and solar system details
        </Text>
      </View>

      <View style={styles.mainPadding}>
        {/* 2. User Identity Card */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.identityRow}>
            <AppAvatar
              name={displayName}
              url={customer?.avatarUrl}
              size={60}
              variant="navy"
            />
            <View style={styles.identityTextCol}>
              <Text style={styles.personName}>{displayName}</Text>
              <Text style={styles.roleText}>
                Customer{customerId ? ` · #${customerId}` : ''}
              </Text>
            </View>
          </View>
        </AppCard>

        {/* 3. Personal Information Card */}
        {personalRows.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            {personalRows.map((row, idx) => {
              const isLast = idx === personalRows.length - 1;
              return (
                <View
                  key={row.label}
                  style={[styles.detailRow, isLast && styles.detailRowLast]}
                >
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  {row.isBadge ? (
                    <Text style={styles.detailValuePill}>{row.value}</Text>
                  ) : (
                    <Text style={styles.detailValue}>{row.value}</Text>
                  )}
                </View>
              );
            })}
          </AppCard>
        ) : null}

        {/* 4. Solar System Information Card */}
        {systemRows.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Solar System Information</Text>
            {systemRows.map((row, idx) => {
              const isLast = idx === systemRows.length - 1;
              return (
                <View
                  key={row.label}
                  style={[styles.detailRow, isLast && styles.detailRowLast]}
                >
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text style={styles.detailValue}>{row.value}</Text>
                </View>
              );
            })}
          </AppCard>
        ) : null}

        {/* 5. Account Actions */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => setShowLogoutConfirm(true)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Sign Out"
        >
          <Ionicons name="log-out-outline" size={18} color="#B42318" />
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Sign Out Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        animationType="fade"
        transparent
        onRequestClose={() => {
          if (!isLoggingOut) setShowLogoutConfirm(false);
        }}
      >
        <View style={styles.logoutModalBackdrop}>
          <AppCard variant="elevated" style={styles.logoutModalCard}>
            <Text style={styles.logoutModalTitle}>Sign Out</Text>
            <Text style={styles.logoutModalBody}>
              Are you sure you want to sign out of SP Solar Solutions? You will
              need to sign in again to access your solar service requests.
            </Text>

            <View style={styles.logoutModalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                style={styles.logoutCancelBtn}
              />
              <AppButton
                title={isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                variant="destructive"
                size="md"
                onPress={handleConfirmLogout}
                isLoading={isLoggingOut || isAuthLoading}
                disabled={isLoggingOut}
                style={styles.logoutDestructiveBtn}
              />
            </View>
          </AppCard>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: spacing['4xl'],
    backgroundColor: colors.background,
  },
  screenHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: 2,
  },
  screenTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.text.secondary,
  },
  mainPadding: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs + 2,
    gap: spacing.md,
  },
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    backgroundColor: colors.surface,
    borderColor: colors.border.default,
    borderWidth: 1,
    ...shadows.sm,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityTextCol: {
    flex: 1,
    gap: 3,
  },
  personName: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  roleText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: spacing.md,
  },
  detailRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  detailLabel: {
    fontSize: 12.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  detailValue: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'right',
  },
  detailValuePill: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
    backgroundColor: colors.navy[50],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.small,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: borderRadius.medium,
    backgroundColor: colors.feedback.errorBg,
    borderWidth: 1,
    borderColor: colors.feedback.errorBorder,
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B42318',
  },
  logoutModalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  logoutModalCard: {
    width: '100%',
    maxWidth: 360,
    padding: spacing.lg,
    borderRadius: borderRadius.large,
    backgroundColor: colors.surface,
  },
  logoutModalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs,
  },
  logoutModalBody: {
    fontSize: 13.5,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  logoutModalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  logoutCancelBtn: {
    flex: 1,
    borderColor: colors.border.default,
  },
  logoutDestructiveBtn: {
    flex: 1,
    backgroundColor: '#D92D20',
  },
});
