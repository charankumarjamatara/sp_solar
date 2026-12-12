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
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { AdminTokenPill } from '../../components/admin/AdminTokenPill';
import { useSalespersonDashboard } from '../../hooks/useSalesperson';
import {
  formatCurrencyInr,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export default function SalespersonDashboardScreen() {
  const router = useRouter();
  const { summary, isLoading, isRefreshing, error, refresh } =
    useSalespersonDashboard();

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  if (isLoading && !summary) {
    return <LoadingView message="Loading your sales dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message={error || 'Unable to load sales dashboard.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  if (!summary) return null;

  const { salesperson } = summary;
  const targetPct = Math.min(
    100,
    Math.round(
      (salesperson.monthlyRevenueInr / Math.max(salesperson.monthlyTargetInr, 1)) * 100
    )
  );

  const leadKpis = [
    {
      label: 'New Leads',
      value: summary.newLeadsCount,
      footnote: 'Awaiting first contact',
      icon: 'sparkles-outline' as const,
      iconBg: '#EFF8FF',
      iconColor: '#175CD3',
      valueColor: '#175CD3',
      statusParam: 'NEW',
    },
    {
      label: 'In Follow-Up',
      value: summary.followUpLeadsCount,
      footnote: 'Contacted & active',
      icon: 'chatbubbles-outline' as const,
      iconBg: '#FFF6ED',
      iconColor: '#C4320A',
      valueColor: '#C4320A',
      statusParam: 'IN_FOLLOW_UP',
    },
    {
      label: 'Qualified',
      value: summary.qualifiedLeadsCount,
      footnote: 'Ready to close',
      icon: 'ribbon-outline' as const,
      iconBg: colors.navy[50],
      iconColor: colors.navy[800],
      valueColor: colors.navy[800],
      statusParam: 'QUALIFIED',
    },
    {
      label: 'Converted',
      value: summary.convertedLeadsCount,
      footnote: 'Closed won',
      icon: 'checkmark-circle-outline' as const,
      iconBg: colors.feedback.successBg,
      iconColor: colors.feedback.success,
      valueColor: colors.feedback.success,
      statusParam: 'CONVERTED',
    },
  ];

  return (
    <ScreenWrapper
      scrollable
      onRefresh={() => refresh(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Salesperson Profile & Quota Card */}
      <AppCard variant="navyHero" style={styles.heroCard}>
        <View style={styles.heroTop}>
          <AppAvatar
            name={salesperson.name}
            url={salesperson.avatarUrl}
            size={52}
            variant="gold"
          />
          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>SOLAR SALES REPRESENTATIVE</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {salesperson.name}
            </Text>
            <Text style={styles.heroTerritory} numberOfLines={1}>
              {salesperson.territory}
            </Text>
          </View>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{salesperson.accountStatus}</Text>
          </View>
        </View>

        <View style={styles.heroStatsStrip}>
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatVal}>{summary.totalLeads}</Text>
            <Text style={styles.heroStatLabel}>Total Leads</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatVal}>{targetPct}%</Text>
            <Text style={styles.heroStatLabel}>Monthly Target</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatVal}>
              {formatCurrencyInr(salesperson.monthlyRevenueInr)}
            </Text>
            <Text style={styles.heroStatLabel}>Booked Value</Text>
          </View>
        </View>
      </AppCard>

      {/* 2. Quick Add Lead CTA */}
      <TouchableOpacity
        style={styles.addLeadBanner}
        activeOpacity={0.85}
        onPress={() => router.push('/(salesperson)/add-lead' as any)}
        accessibilityRole="button"
      >
        <View style={styles.addLeadIconWrap}>
          <Ionicons name="add" size={24} color={colors.navy[900]} />
        </View>
        <View style={styles.addLeadTextCol}>
          <Text style={styles.addLeadTitle}>Add New Customer Lead</Text>
          <Text style={styles.addLeadSubtitle}>
            Capture residential, commercial, or industrial solar inquiry
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={18} color={colors.gold[300]} />
      </TouchableOpacity>

      {/* Unread Admin Feedback Alert */}
      {summary.unreadFeedbackCount > 0 ? (
        <TouchableOpacity
          style={styles.feedbackAlertCard}
          activeOpacity={0.8}
          onPress={() => router.push('/(salesperson)/leads' as any)}
        >
          <Ionicons name="chatbubble-ellipses" size={18} color={colors.navy[800]} />
          <Text style={styles.feedbackAlertText}>
            You have {summary.unreadFeedbackCount} unread Admin feedback message
            {summary.unreadFeedbackCount > 1 ? 's' : ''} on your leads.
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.navy[800]} />
        </TouchableOpacity>
      ) : null}

      {/* 3. Lead Pipeline Breakdown */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Lead Pipeline</Text>
        <TouchableOpacity
          onPress={() => router.push('/(salesperson)/leads' as any)}
          style={styles.sectionLink}
        >
          <Text style={styles.sectionLinkText}>My Leads</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      <View style={styles.kpiGrid}>
        {leadKpis.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.kpiCard}
            activeOpacity={0.78}
            onPress={() =>
              router.push({
                pathname: '/(salesperson)/leads',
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

      {/* Rejected / Lost Row */}
      <AppCard
        variant="elevated"
        style={styles.closedOutCard}
        onPress={() =>
          router.push({
            pathname: '/(salesperson)/leads',
            params: { status: 'CLOSED_OUT' },
          } as any)
        }
      >
        <View style={styles.closedOutLeft}>
          <View style={styles.closedOutIcon}>
            <Ionicons name="close-circle-outline" size={18} color="#B42318" />
          </View>
          <View>
            <Text style={styles.closedOutTitle}>Rejected or Lost Leads</Text>
            <Text style={styles.closedOutSub}>
              Review archived or ineligible inquiries
            </Text>
          </View>
        </View>
        <View style={styles.closedOutRight}>
          <Text style={styles.closedOutCount}>{summary.lostOrRejectedCount}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
        </View>
      </AppCard>

      {/* 4. Recent Lead Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Lead Activity</Text>
        <TouchableOpacity
          onPress={() => router.push('/(salesperson)/leads' as any)}
          style={styles.sectionLink}
        >
          <Text style={styles.sectionLinkText}>View All</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      {summary.recentActivity.length > 0 ? (
        <AppCard variant="elevated" style={styles.activityCard}>
          {summary.recentActivity.map((act, idx) => {
            const meta = getLeadStatusMeta(act.status);
            return (
              <TouchableOpacity
                key={act.id}
                style={[
                  styles.activityRow,
                  idx < summary.recentActivity.length - 1 &&
                    styles.activityRowBorder,
                ]}
                activeOpacity={0.75}
                onPress={() =>
                  router.push(`/(salesperson)/leads/${act.leadId}` as any)
                }
              >
                <View style={styles.activityTop}>
                  <Text style={styles.activityTitle} numberOfLines={1}>
                    {act.title}
                  </Text>
                  <AdminTokenPill token={meta} size="sm" showDot={false} />
                </View>
                <Text style={styles.activitySub} numberOfLines={2}>
                  {act.subtitle}
                </Text>
                <View style={styles.activityFooter}>
                  <Text style={styles.activityTime}>
                    Updated {formatRelativeTime(act.timestamp)}
                  </Text>
                  {act.hasUnreadAdminFeedback ? (
                    <Text style={styles.unreadTag}>Unread Admin Feedback</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </AppCard>
      ) : (
        <AppCard variant="outlined" style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No lead activity yet. Tap &ldquo;Add New Customer Lead&rdquo; to begin.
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
    marginBottom: spacing.md,
  },
  heroInfo: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 9.5,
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
  heroTerritory: {
    fontSize: 11.5,
    color: colors.navy[200],
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    borderWidth: 1,
    borderColor: '#4ADE80',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#BBF7D0',
  },
  heroStatsStrip: {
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
  heroStatVal: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.white,
  },
  heroStatLabel: {
    fontSize: 10,
    color: colors.navy[200],
    marginTop: 1,
  },
  heroDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  addLeadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[800],
    borderRadius: borderRadius.large,
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm + 2,
    ...shadows.sm,
  },
  addLeadIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.gold[400],
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLeadTextCol: {
    flex: 1,
  },
  addLeadTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
  addLeadSubtitle: {
    fontSize: 11.5,
    color: colors.navy[200],
    marginTop: 1,
  },
  feedbackAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[400],
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  feedbackAlertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[900],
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
    marginBottom: spacing.sm + 2,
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
  closedOutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.lg,
  },
  closedOutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  closedOutIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEF3F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedOutTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  closedOutSub: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 1,
  },
  closedOutRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  closedOutCount: {
    fontSize: 17,
    fontWeight: '800',
    color: '#B42318',
  },
  activityCard: {
    padding: 0,
    borderRadius: borderRadius.large,
    overflow: 'hidden',
  },
  activityRow: {
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    gap: 3,
  },
  activityRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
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
  activitySub: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  activityFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  activityTime: {
    fontSize: 10.5,
    color: colors.text.muted,
  },
  unreadTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.gold[700],
  },
  emptyCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
