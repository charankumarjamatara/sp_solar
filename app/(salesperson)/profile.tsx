import React, { useCallback, useRef, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { FieldButton } from '../../components/field';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppCard } from '../../components/ui/AppCard';
import { LoadingView } from '../../components/ui/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { useSalespersonDashboard } from '../../hooks/useSalesperson';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../constants/fieldTheme';

interface ProfileDetailRow {
  label: string;
  value: string;
  isBadge?: boolean;
}

export default function SalespersonProfileScreen() {
  const { salespersonUser, logout, isLoading: isAuthLoading } = useAuth();
  const { summary, isLoading, isRefreshing, refresh } =
    useSalespersonDashboard();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutLockRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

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

  const person = summary?.salesperson || salespersonUser;

  if (isLoading && !person) {
    return <LoadingView message="Loading your profile..." color="navy" />;
  }

  const rawStatus = person?.accountStatus || 'ACTIVE';
  const statusMeta =
    rawStatus === 'ON_LEAVE'
      ? {
          label: 'On Leave',
          bg: colors.feedback.warningBg,
          text: '#B54708',
          border: colors.feedback.warningBorder,
        }
      : rawStatus === 'INACTIVE'
        ? {
            label: 'Inactive',
            bg: colors.surfaceSubtle,
            text: colors.text.secondary,
            border: colors.border.default,
          }
        : {
            label: 'Active',
            bg: colors.feedback.successBg,
            text: '#027A48',
            border: colors.feedback.successBorder,
          };

  const employeeId = person?.id?.trim();
  const displayName = person?.name?.trim() || 'Salesperson';

  const personalRows: ProfileDetailRow[] = [];
  if (person?.name?.trim()) {
    personalRows.push({
      label: 'Salesperson Name',
      value: person.name.trim(),
    });
  }
  if (employeeId) {
    personalRows.push({
      label: 'Employee ID',
      value: `#${employeeId}`,
      isBadge: true,
    });
  }
  if (person?.phoneNumber?.trim()) {
    personalRows.push({
      label: 'Phone Number',
      value: person.phoneNumber.trim(),
    });
  }
  if (person?.email?.trim()) {
    personalRows.push({
      label: 'Email Address',
      value: person.email.trim(),
    });
  }

  const workRows: ProfileDetailRow[] = [];
  if (person?.territory?.trim()) {
    workRows.push({
      label: 'Assigned Territory',
      value: person.territory.trim(),
    });
  }
  workRows.push({
    label: 'Account Status',
    value: statusMeta.label,
  });

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => refresh(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.contentContainer}
    >
      {/* 1. Profile Heading */}
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Profile</Text>
        <Text style={styles.screenSubtitle}>
          Your account and sales summary
        </Text>
      </View>

      <View style={styles.mainPadding}>
        {/* 2. User Identity Card */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.identityRow}>
            <AppAvatar
              name={displayName}
              url={person?.avatarUrl}
              size={60}
              variant="navy"
            />
            <View style={styles.identityTextCol}>
              <Text style={styles.personName}>{displayName}</Text>
              <Text style={styles.roleText}>
                Salesperson{employeeId ? ` · #${employeeId}` : ''}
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

        {/* 4. Work Information Card */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Work Information</Text>

          {workRows.map((row, idx) => {
            const isLast = idx === workRows.length - 1 && !summary;
            return (
              <View
                key={row.label}
                style={[styles.detailRow, isLast && styles.detailRowLast]}
              >
                <Text style={styles.detailLabel}>{row.label}</Text>
                {row.label === 'Account Status' ? (
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: statusMeta.bg,
                        borderColor: statusMeta.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: statusMeta.text },
                      ]}
                    >
                      {row.value}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.detailValue}>{row.value}</Text>
                )}
              </View>
            );
          })}

          {summary ? (
            <View style={styles.metricsRow}>
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>{summary.totalLeads}</Text>
                <Text style={styles.metricLabel}>Total Leads</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>
                  {summary.salesperson.activeLeadsCount}
                </Text>
                <Text style={styles.metricLabel}>Active Leads</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>
                  {summary.convertedLeadsCount}
                </Text>
                <Text style={styles.metricLabel}>Converted Leads</Text>
              </View>
            </View>
          ) : null}
        </AppCard>

        {/* 5. Sign Out Action */}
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
              return to the role selection screen.
            </Text>

            <View style={styles.logoutModalActions}>
              <FieldButton
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                style={{ flex: 1 }}
              />
              <FieldButton
                title={isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                variant="destructive"
                size="sm"
                onPress={handleConfirmLogout}
                isLoading={isLoggingOut || isAuthLoading}
                disabled={isLoggingOut}
                style={{ flex: 1 }}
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
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: 2,
  },
  screenTitle: {
    ...fieldTypography.pageTitle,
  },
  screenSubtitle: {
    ...fieldTypography.pageSubtitle,
  },
  mainPadding: {
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.xs + 2,
    gap: spacing.md,
  },
  card: {
    padding: fieldLayout.cardPadding,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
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
    ...fieldTypography.sectionTitle,
    color: colors.navy[800],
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
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  metricVal: {
    ...fieldTypography.metricValue,
    color: colors.text.primary,
  },
  metricLabel: {
    ...fieldTypography.metricLabel,
    marginTop: 2,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border.subtle,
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
    borderRadius: fieldLayout.cardRadius,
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
  },
});
