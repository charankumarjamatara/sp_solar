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
import {
  opCardShadow,
  opLayout,
  opTypography,
} from '../../constants/operationalTheme';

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

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>More</Text>
        <Text style={styles.pageSubtitle}>
          Reports, administrator profile & session controls
        </Text>
      </View>

      {/* Admin Identity Card */}
      <AppCard variant="elevated" style={styles.profileCard}>
        <View style={styles.profileRow}>
          <AppAvatar
            name={adminUser?.name || 'Admin'}
            url={adminUser?.avatarUrl}
            size={52}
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

      {/* Primary Entry Point for Reports & Analytics */}
      <Text style={styles.sectionHeading}>Operations Reporting</Text>
      <TouchableOpacity
        style={styles.reportCard}
        activeOpacity={0.75}
        onPress={() => router.push('/(admin)/reports' as any)}
        accessibilityRole="button"
        accessibilityLabel="Open Reports and Analytics"
      >
        <View style={styles.iconCircle}>
          <Ionicons name="bar-chart-outline" size={18} color={colors.navy[800]} />
        </View>
        <View style={styles.listTextCol}>
          <Text style={styles.listTitle}>Reports & Analytics</Text>
          <Text style={styles.listSubtitle}>
            Daily service, ticket, technician & sales summaries
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
      </TouchableOpacity>

      {/* Environment Notice */}
      <View style={styles.mockNoticeCard}>
        <Text style={styles.mockNoticeText}>
          Demo Mode: Data is stored in memory for this session only and resets when the app restarts.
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
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 14,
  },
  pageTitle: {
    ...opTypography.pageTitle,
    color: colors.navy[800],
  },
  pageSubtitle: {
    ...opTypography.pageSubtitle,
    marginTop: 2,
  },
  profileCard: {
    marginBottom: opLayout.sectionGap,
    padding: opLayout.cardPadding,
    borderRadius: opLayout.cardRadius,
    ...opCardShadow,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileInfo: {
    flex: 1,
  },
  adminName: {
    ...opTypography.cardTitle,
    fontSize: 16.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  adminTitle: {
    ...opTypography.caption,
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 1,
  },
  adminEmail: {
    ...opTypography.caption,
    fontWeight: '400',
    marginTop: 2,
  },
  sectionHeading: {
    ...opTypography.sectionTitle,
    marginBottom: 10,
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    padding: opLayout.cardPadding,
    borderWidth: 1,
    borderColor: colors.border.default,
    marginBottom: opLayout.sectionGap,
    ...opCardShadow,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  listTextCol: {
    flex: 1,
    marginRight: 8,
  },
  listTitle: {
    ...opTypography.cardTitle,
    color: colors.navy[800],
  },
  listSubtitle: {
    ...opTypography.caption,
    fontWeight: '400',
    marginTop: 1,
  },
  mockNoticeCard: {
    backgroundColor: colors.navy[50],
    borderWidth: 1,
    borderColor: colors.navy[100],
    borderRadius: opLayout.inputRadius,
    padding: 12,
    marginBottom: opLayout.sectionGap,
  },
  mockNoticeText: {
    ...opTypography.caption,
    lineHeight: 16.5,
    color: colors.navy[800],
  },
  logoutButton: {
    height: opLayout.buttonHeight + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: opLayout.cardRadius,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
  },
  logoutButtonText: {
    ...opTypography.buttonLabel,
    color: '#D92D20',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    padding: 20,
    borderRadius: 18,
    alignItems: 'center',
  },
  modalTitle: {
    ...opTypography.sectionTitle,
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 6,
  },
  modalBody: {
    ...opTypography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
  },
});
