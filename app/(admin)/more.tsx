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
import { useAuth } from '../../hooks/useAuth';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

export default function AdminOperationsHubScreen() {
  const router = useRouter();
  const { adminUser, logout, isLoading } = useAuth();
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

  const directoryItems = [
    {
      title: 'Customer Management',
      subtitle: 'Registered customers, contact details & ticket history',
      icon: 'people-outline' as const,
      route: '/(admin)/customers',
    },
    {
      title: 'Reports & Analytics',
      subtitle: 'Daily service, resolution, technician & sales summaries',
      icon: 'bar-chart-outline' as const,
      route: '/(admin)/reports',
    },
    {
      title: 'Service Ticket Queue',
      subtitle: 'Assign technicians, track repair status & review photos',
      icon: 'receipt-outline' as const,
      route: '/(admin)/tickets',
    },
    {
      title: 'Technician Roster',
      subtitle: 'Profiles, active workload, completed jobs & daily reports',
      icon: 'construct-outline' as const,
      route: '/(admin)/technicians',
    },
    {
      title: 'Salespersons & Leads',
      subtitle: 'Lead pipeline, status updates & sales performance',
      icon: 'trending-up-outline' as const,
      route: '/(admin)/leads',
    },
  ];

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Operations Directory</Text>
        <Text style={styles.pageSubtitle}>
          Access all SP Solar management modules and administrator settings.
        </Text>
      </View>

      {/* Admin Identity Card */}
      <AppCard variant="elevated" style={styles.profileCard}>
        <View style={styles.profileRow}>
          <AppAvatar
            name={adminUser?.name || 'Admin'}
            url={adminUser?.avatarUrl}
            size={56}
            variant="navy"
          />
          <View style={styles.profileInfo}>
            <Text style={styles.adminName}>
              {adminUser?.name || 'Vikram Nair'}
            </Text>
            <Text style={styles.adminTitle}>
              {adminUser?.title || 'Operations Administrator'}
            </Text>
            <Text style={styles.adminEmail}>
              {adminUser?.email || 'vikram.nair@spsolar.com'}
            </Text>
          </View>
        </View>
      </AppCard>

      {/* Directory Links */}
      <Text style={styles.sectionHeading}>Modules</Text>
      <AppCard variant="elevated" style={styles.listCard}>
        {directoryItems.map((item, idx) => (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.listRow,
              idx < directoryItems.length - 1 && styles.listRowBorder,
            ]}
            activeOpacity={0.75}
            onPress={() => router.push(item.route as any)}
            accessibilityRole="button"
          >
            <View style={styles.iconCircle}>
              <Ionicons name={item.icon} size={18} color={colors.navy[800]} />
            </View>
            <View style={styles.listTextCol}>
              <Text style={styles.listTitle}>{item.title}</Text>
              <Text style={styles.listSubtitle}>{item.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
          </TouchableOpacity>
        ))}
      </AppCard>

      {/* Environment Notice */}
      <View style={styles.mockNoticeCard}>
        <Ionicons name="information-circle-outline" size={18} color={colors.navy[700]} />
        <Text style={styles.mockNoticeText}>
          Phase 1 Frontend Preview: Operations data uses local in-memory mock services. Changes are active during the current session and will connect to the live backend in Phase 5.
        </Text>
      </View>

      {/* Sign Out */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => setShowLogoutConfirm(true)}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Sign out of Admin account"
      >
        <Ionicons name="log-out-outline" size={18} color="#D92D20" />
        <Text style={styles.logoutButtonText}>Sign Out</Text>
      </TouchableOpacity>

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
              Sign out of the SP Solar Admin Operations Portal? You will return to the login screen.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                style={styles.modalBtn}
              />
              <AppButton
                title={isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                variant="destructive"
                size="md"
                onPress={handleConfirmLogout}
                isLoading={isLoggingOut || isLoading}
                disabled={isLoggingOut}
                style={styles.modalBtn}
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
  profileCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  adminName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  adminTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 1,
  },
  adminEmail: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs + 2,
  },
  listCard: {
    padding: 0,
    borderRadius: borderRadius.large,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
  },
  listRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  listTextCol: {
    flex: 1,
    marginRight: spacing.xs,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navy[800],
  },
  listSubtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  mockNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
    backgroundColor: colors.navy[50],
    borderWidth: 1,
    borderColor: colors.navy[100],
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  mockNoticeText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16.5,
    color: colors.navy[800],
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
  modalBtn: {
    flex: 1,
  },
});
