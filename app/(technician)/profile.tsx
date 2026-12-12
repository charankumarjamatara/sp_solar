import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppButton } from '../../components/ui/AppButton';
import { AdminTokenPill } from '../../components/admin/AdminTokenPill';
import { useAuth } from '../../hooks/useAuth';
import { getTechnicianAvailabilityMeta } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

export default function TechnicianProfileScreen() {
  const router = useRouter();
  const { technicianUser, logout, isLoading } = useAuth();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutConfirm(false);
      router.replace('/(auth)/select-role' as any);
    } catch {
      setIsLoggingOut(false);
    }
  };

  const availMeta = getTechnicianAvailabilityMeta(
    technicianUser?.availability || 'AVAILABLE'
  );

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Profile</Text>
        <Text style={styles.pageSubtitle}>
          Your technician credentials and field assignment details
        </Text>
      </View>

      {/* Technician Identity Card */}
      <AppCard variant="elevated" style={styles.identityCard}>
        <View style={styles.identityRow}>
          <AppAvatar
            name={technicianUser?.name || 'Technician'}
            url={technicianUser?.avatarUrl}
            size={62}
            variant="navy"
          />
          <View style={styles.identityInfo}>
            <Text style={styles.techName} numberOfLines={1}>
              {technicianUser?.name || 'Field Technician'}
            </Text>
            {technicianUser?.specialization ? (
              <Text style={styles.techSpec} numberOfLines={1}>
                {technicianUser.specialization}
              </Text>
            ) : null}
            <View style={{ marginTop: 6 }}>
              <AdminTokenPill token={availMeta} size="sm" />
            </View>
          </View>
        </View>
      </AppCard>

      {/* Account & Region Details Card */}
      <AppCard variant="elevated" style={styles.detailsCard}>
        <View style={styles.detailsHeader}>
          <View style={styles.headerIconCircle}>
            <Ionicons name="id-card-outline" size={16} color={colors.navy[800]} />
          </View>
          <Text style={styles.detailsTitle}>Technician Details</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Technician ID</Text>
          <Text style={styles.detailValuePill}>
            #{technicianUser?.id || 'tech_1'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Phone Number</Text>
          <Text style={styles.detailValue}>
            {technicianUser?.phoneNumber || '—'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Email Address</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {technicianUser?.email || '—'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Service Region</Text>
          <Text style={styles.detailValue} numberOfLines={2}>
            {technicianUser?.serviceZone || 'Assigned Zone'}
          </Text>
        </View>

        <View style={[styles.detailRow, styles.detailRowLast]}>
          <Text style={styles.detailLabel}>Availability</Text>
          <Text style={styles.detailValue}>{availMeta.label}</Text>
        </View>
      </AppCard>

      {/* Sign Out CTA */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => setShowLogoutConfirm(true)}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Sign out of technician account"
      >
        <Ionicons name="log-out-outline" size={18} color="#D92D20" />
        <Text style={styles.logoutButtonText}>Sign Out</Text>
      </TouchableOpacity>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        animationType="fade"
        transparent
        onRequestClose={() => {
          if (!isLoggingOut) setShowLogoutConfirm(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <AppCard variant="elevated" style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="log-out" size={26} color="#D92D20" />
            </View>
            <Text style={styles.modalTitle}>Sign Out</Text>
            <Text style={styles.modalBody}>
              Are you sure you want to sign out of the Technician Field Portal? You will need to sign in again to view assigned jobs.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                style={{ flex: 1 }}
              />
              <AppButton
                title={isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                variant="destructive"
                size="md"
                onPress={handleConfirmLogout}
                isLoading={isLoggingOut || isLoading}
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
  content: {
    paddingBottom: spacing['3xl'],
  },
  headerBlock: {
    marginBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  identityCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityInfo: {
    flex: 1,
  },
  techName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techSpec: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  detailsCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  headerIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: spacing.sm,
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
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
    textAlign: 'right',
    flex: 1,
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
    paddingVertical: 14,
    borderRadius: borderRadius.large,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#D92D20',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    padding: spacing.xl,
    borderRadius: borderRadius.extraLarge,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FEF3F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 6,
  },
  modalBody: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
});
