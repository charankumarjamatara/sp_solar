import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { StatusPill } from '../../components/ui/StatusPill';
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { AdminTokenPill } from '../../components/admin/AdminTokenPill';
import { useTechnicianDashboard } from '../../hooks/useTechnician';
import {
  formatRelativeTime,
  getTechnicianAvailabilityMeta,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export default function TechnicianDashboardScreen() {
  const router = useRouter();
  const { summary, isLoading, isRefreshing, error, refresh } =
    useTechnicianDashboard();

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  if (isLoading && !summary) {
    return <LoadingView message="Loading your field dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message={error || 'Unable to load technician dashboard.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  if (!summary) return null;

  const { technician } = summary;
  const availMeta = getTechnicianAvailabilityMeta(technician.availability);

  const jobKpis = [
    {
      label: 'New Assignments',
      value: summary.newAssignments,
      footnote: 'Ready to acknowledge/start',
      icon: 'notifications-outline' as const,
      iconBg: '#EFF8FF',
      iconColor: '#175CD3',
      valueColor: '#175CD3',
      statusParam: 'ASSIGNED',
    },
    {
      label: 'In Progress',
      value: summary.inProgressCount,
      footnote: 'Active field work',
      icon: 'construct-outline' as const,
      iconBg: colors.gold[100],
      iconColor: colors.gold[700],
      valueColor: colors.gold[700],
      statusParam: 'IN_PROGRESS',
    },
    {
      label: 'Awaiting Review',
      value: summary.awaitingReviewCount,
      footnote: 'Pending admin sign-off',
      icon: 'hourglass-outline' as const,
      iconBg: '#F4F3FF',
      iconColor: '#5925DC',
      valueColor: '#5925DC',
      statusParam: 'AWAITING_ADMIN_REVIEW',
    },
    {
      label: 'Completed Jobs',
      value: summary.completedCount,
      footnote: 'Approved & closed',
      icon: 'checkmark-circle-outline' as const,
      iconBg: colors.feedback.successBg,
      iconColor: colors.feedback.success,
      valueColor: colors.feedback.success,
      statusParam: 'COMPLETED',
    },
  ];

  return (
    <ScreenWrapper
      scrollable
      onRefresh={() => refresh(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Technician Profile & Shift Summary Card */}
      <AppCard variant="navyHero" style={styles.heroCard}>
        <View style={styles.heroTop}>
          <AppAvatar
            name={technician.name}
            url={technician.avatarUrl}
            size={52}
            variant="gold"
          />
          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>FIELD TECHNICIAN</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {technician.name}
            </Text>
            <Text style={styles.heroSpec} numberOfLines={1}>
              {technician.specialization || 'Solar Service Specialist'}
            </Text>
          </View>
          <AdminTokenPill token={availMeta} size="sm" />
        </View>

        <View style={styles.zoneRow}>
          <Ionicons name="location-outline" size={14} color={colors.gold[300]} />
          <Text style={styles.zoneText} numberOfLines={1}>
            {technician.serviceZone}
          </Text>
        </View>

        <View style={styles.heroFooterStrip}>
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatValue}>{summary.totalAssigned}</Text>
            <Text style={styles.heroStatLabel}>Total Assigned</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatValue}>
              {summary.newAssignments + summary.inProgressCount}
            </Text>
            <Text style={styles.heroStatLabel}>Active Queue</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatValue}>{technician.completedJobsCount}</Text>
            <Text style={styles.heroStatLabel}>Lifetime Jobs</Text>
          </View>
        </View>
      </AppCard>

      {/* 2. Quick Actions */}
      <View style={styles.quickActionsRow}>
        <TouchableOpacity
          style={styles.primaryQuickAction}
          activeOpacity={0.85}
          onPress={() => router.push('/(technician)/jobs' as any)}
          accessibilityRole="button"
        >
          <View style={styles.quickActionIconGold}>
            <Ionicons name="construct" size={20} color={colors.navy[900]} />
          </View>
          <View style={styles.quickActionTextCol}>
            <Text style={styles.quickActionTitleLight}>My Assigned Jobs</Text>
            <Text style={styles.quickActionSubLight}>
              View & update tickets
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={colors.gold[300]} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryQuickAction}
          activeOpacity={0.8}
          onPress={() => router.push('/(technician)/reports/new' as any)}
          accessibilityRole="button"
        >
          <View style={styles.quickActionIconNavy}>
            <Ionicons name="document-text-outline" size={20} color={colors.navy[800]} />
          </View>
          <View style={styles.quickActionTextCol}>
            <Text style={styles.quickActionTitleDark}>Daily Report</Text>
            <Text style={styles.quickActionSubDark}>Log today&apos;s work</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={colors.navy[800]} />
        </TouchableOpacity>
      </View>

      {/* 3. Job Status Breakdown Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>My Workload Overview</Text>
        <TouchableOpacity
          onPress={() => router.push('/(technician)/jobs' as any)}
          style={styles.sectionLink}
        >
          <Text style={styles.sectionLinkText}>All Jobs</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      <View style={styles.kpiGrid}>
        {jobKpis.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.kpiCard}
            activeOpacity={0.78}
            onPress={() =>
              router.push({
                pathname: '/(technician)/jobs',
                params: { status: item.statusParam },
              } as any)
            }
            accessibilityRole="button"
          >
            <View style={styles.kpiTopRow}>
              <Text style={styles.kpiLabel}>{item.label}</Text>
              <View style={[styles.kpiIconBadge, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon} size={15} color={item.iconColor} />
              </View>
            </View>
            <Text style={[styles.kpiValue, { color: item.valueColor }]}>
              {item.value}
            </Text>
            <Text style={styles.kpiFootnote}>{item.footnote}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 4. Recent Service Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Service Activity</Text>
        <TouchableOpacity
          onPress={() => router.push('/(technician)/reports' as any)}
          style={styles.sectionLink}
        >
          <Text style={styles.sectionLinkText}>Daily Reports</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      {summary.recentActivity.length > 0 ? (
        <AppCard variant="elevated" style={styles.activityCard}>
          {summary.recentActivity.map((act, idx) => (
            <TouchableOpacity
              key={act.id}
              style={[
                styles.activityRow,
                idx < summary.recentActivity.length - 1 && styles.activityRowBorder,
              ]}
              activeOpacity={0.75}
              onPress={() => router.push(`/(technician)/jobs/${act.ticketId}` as any)}
            >
              <View style={styles.activityTextCol}>
                <View style={styles.activityTop}>
                  <Text style={styles.activityTitle} numberOfLines={1}>
                    {act.title}
                  </Text>
                  <StatusPill status={act.status} size="sm" showDot={false} />
                </View>
                <Text style={styles.activityMsg} numberOfLines={2}>
                  {act.message}
                </Text>
                <Text style={styles.activityTime}>
                  Updated {formatRelativeTime(act.timestamp)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </AppCard>
      ) : (
        <AppCard variant="outlined" style={styles.emptyActivityCard}>
          <Text style={styles.emptyActivityText}>
            No recent ticket activity for your account.
          </Text>
        </AppCard>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing['3xl'],
  },
  heroCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginBottom: spacing.xs + 2,
  },
  heroInfo: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold[300],
    letterSpacing: 0.9,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
    marginTop: 1,
  },
  heroSpec: {
    fontSize: 11.5,
    color: colors.navy[200],
    marginTop: 1,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: spacing.md,
  },
  zoneText: {
    fontSize: 12,
    color: colors.gold[200],
    flex: 1,
  },
  heroFooterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[900],
    borderRadius: borderRadius.medium,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  heroStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  heroStatLabel: {
    fontSize: 10.5,
    color: colors.navy[200],
    marginTop: 1,
  },
  heroDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  primaryQuickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[800],
    borderRadius: borderRadius.large,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
    ...shadows.sm,
  },
  quickActionIconGold: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.gold[400],
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionTextCol: {
    flex: 1,
  },
  quickActionTitleLight: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  quickActionSubLight: {
    fontSize: 10.5,
    color: colors.navy[200],
    marginTop: 1,
  },
  secondaryQuickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
    ...shadows.sm,
  },
  quickActionIconNavy: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionTitleDark: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
  },
  quickActionSubDark: {
    fontSize: 10.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  sectionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  sectionLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.gold[700],
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...shadows.sm,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
    flex: 1,
    marginRight: 4,
  },
  kpiIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
    marginBottom: 2,
  },
  kpiFootnote: {
    fontSize: 10.5,
    color: colors.text.muted,
  },
  activityCard: {
    padding: 0,
    borderRadius: borderRadius.large,
    overflow: 'hidden',
  },
  activityRow: {
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  activityRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  activityTextCol: {
    gap: 3,
  },
  activityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  activityTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  activityMsg: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  activityTime: {
    fontSize: 10.5,
    color: colors.text.muted,
  },
  emptyActivityCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyActivityText: {
    fontSize: 13,
    color: colors.text.secondary,
  },
});
