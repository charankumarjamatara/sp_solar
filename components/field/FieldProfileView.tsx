import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../common/ScreenWrapper';
import { AppAvatar } from '../ui/AppAvatar';
import { AppButton } from '../ui/AppButton';
import { AppCard } from '../ui/AppCard';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';
import { fieldTypography } from '../../constants/fieldTheme';

export interface FieldProfileDetailRow {
  label: string;
  value: string;
  isBadge?: boolean;
}

export interface FieldProfileViewProps {
  subtitle: string;
  name: string;
  roleOrSpec: string;
  avatarUrl?: string;
  statusLabel: string;
  statusBg: string;
  statusText: string;
  statusBorder: string;
  statusDot: string;
  detailsTitle: string;
  details: FieldProfileDetailRow[];
  logoutConfirmBody: string;
  isAuthLoading: boolean;
  onLogout: () => Promise<void>;
}

/**
 * Shared Profile Screen View for Technician & Salesperson Portals.
 * Mirrors the Customer Portal Profile screen's clean typography, card styling,
 * icon circle, and Sign Out confirmation modal.
 */
export const FieldProfileView: React.FC<FieldProfileViewProps> = ({
  subtitle,
  name,
  roleOrSpec,
  avatarUrl,
  statusLabel,
  statusBg,
  statusText,
  statusBorder,
  statusDot,
  detailsTitle,
  details,
  logoutConfirmBody,
  isAuthLoading,
  onLogout,
}) => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
      setShowLogoutConfirm(false);
    } catch {
      setIsLoggingOut(false);
    }
  };

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      contentContainerStyle={styles.contentContainer}
    >
      {/* 1. Screen Header Introduction */}
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Profile</Text>
        <Text style={styles.screenSubtitle}>{subtitle}</Text>
      </View>

      <View style={styles.mainPadding}>
        {/* 2. Identity Card */}
        <AppCard variant="elevated" style={styles.identityCard}>
          <View style={styles.identityRow}>
            <AppAvatar name={name} url={avatarUrl} size={60} variant="navy" />
            <View style={styles.identityTextCol}>
              <Text style={styles.personName} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.roleText} numberOfLines={1}>
                {roleOrSpec}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusBg, borderColor: statusBorder },
                ]}
              >
                <View style={[styles.statusDot, { backgroundColor: statusDot }]} />
                <Text style={[styles.statusBadgeText, { color: statusText }]}>
                  {statusLabel}
                </Text>
              </View>
            </View>
          </View>
        </AppCard>

        {/* 3. Account Details Card */}
        <AppCard variant="elevated" style={styles.detailsCard}>
          <View style={styles.detailsHeader}>
            <View style={styles.headerIconCircle}>
              <Ionicons name="person-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.detailsTitle}>{detailsTitle}</Text>
          </View>

          {details.map((row, idx) => {
            const isLast = idx === details.length - 1;
            return (
              <View
                key={row.label}
                style={[styles.detailRow, isLast && styles.detailRowLast]}
              >
                <Text style={styles.detailLabel}>{row.label}</Text>
                {row.isBadge ? (
                  <Text style={styles.detailValuePill}>{row.value}</Text>
                ) : (
                  <Text style={styles.detailValue} numberOfLines={2}>
                    {row.value}
                  </Text>
                )}
              </View>
            );
          })}
        </AppCard>

        {/* 4. Sign Out Action */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => setShowLogoutConfirm(true)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={18} color="#D92D20" />
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Branded Sign Out Confirmation Modal */}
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
            <View style={styles.logoutIconCircle}>
              <Ionicons name="log-out" size={26} color="#D92D20" />
            </View>

            <Text style={styles.logoutModalTitle}>Sign Out</Text>
            <Text style={styles.logoutModalBody}>{logoutConfirmBody}</Text>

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
};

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
    ...fieldTypography.pageTitle,
  },
  screenSubtitle: {
    ...fieldTypography.pageSubtitle,
  },
  mainPadding: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs + 2,
    gap: spacing.md,
  },
  identityCard: {
    padding: spacing.md + 2,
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
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  roleText: {
    fontSize: 12.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    marginTop: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsCard: {
    padding: spacing.md + 2,
    borderRadius: borderRadius.large,
    backgroundColor: colors.surface,
    borderColor: colors.border.default,
    borderWidth: 1,
    ...shadows.sm,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  headerIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EAF0F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: 12,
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
    fontSize: 13,
    fontWeight: '600',
    color: colors.navy[800],
    textAlign: 'right',
    flex: 1,
  },
  detailValuePill: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
    backgroundColor: '#EAF0F8',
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
    borderRadius: borderRadius.large,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    marginTop: spacing.xxs,
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#D92D20',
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
    maxWidth: 380,
    padding: spacing.xl,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  logoutIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FEF3F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoutModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 8,
  },
  logoutModalBody: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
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
