import React, { useCallback, useEffect, useState } from 'react';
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
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { useAuth } from '../../hooks/useAuth';
import { adminService } from '../../services/admin/adminService';
import { AdminDashboardSummary } from '../../types/admin';
import { formatRelativeTime } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { adminUser } = useAuth();

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadSummary = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const data = await adminService.getDashboardSummary();
      setSummary(data);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService
      .getDashboardSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setError(false);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      adminService
        .getDashboardSummary()
        .then(setSummary)
        .catch(() => {});
    }, [])
  );

  if (isLoading && !summary) {
    return <LoadingView message="Loading operations dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message="Unable to load operations summary."
        onRetry={() => loadSummary(false)}
      />
    );
  }

  if (!summary) return null;

  const ticketKpis = [
    {
      label: 'Total Tickets',
      value: summary.totalTickets,
      footnote: 'All service requests',
      icon: 'receipt-outline' as const,
      iconBg: colors.navy[50],
      iconColor: colors.navy[800],
      valueColor: colors.navy[800],
      statusParam: 'ALL',
    },
    {
      label: 'Open & Pending',
      value: summary.openPendingTickets,
      footnote: 'Raised & assigned',
      icon: 'alert-circle-outline' as const,
      iconBg: '#FEF3F2',
      iconColor: '#B42318',
      valueColor: '#B42318',
      statusParam: 'OPEN_PENDING',
    },
    {
      label: 'In Progress',
      value: summary.inProgressTickets,
      footnote: 'Active field repair',
      icon: 'construct-outline' as const,
      iconBg: colors.gold[100],
      iconColor: colors.gold[700],
      valueColor: colors.gold[700],
      statusParam: 'IN_PROGRESS',
    },
    {
      label: 'Resolved',
      value: summary.resolvedTickets,
      footnote: 'Resolved & closed',
      icon: 'checkmark-circle-outline' as const,
      iconBg: colors.feedback.successBg,
      iconColor: colors.feedback.success,
      valueColor: colors.feedback.success,
      statusParam: 'RESOLVED',
    },
  ];

  const moduleLinks = [
    {
      title: 'Customer Directory',
      subtitle: `${summary.totalCustomers} registered accounts & solar sites`,
      icon: 'people-outline' as const,
      route: '/(admin)/customers',
    },
    {
      title: 'Salespersons & Leads',
      subtitle: `${summary.activePipelineLeads} active pipeline leads`,
      icon: 'briefcase-outline' as const,
      route: '/(admin)/leads',
    },
    {
      title: 'Reports & Analytics',
      subtitle: 'Service, technician & sales summaries',
      icon: 'bar-chart-outline' as const,
      route: '/(admin)/reports',
    },
  ];

  return (
    <ScreenWrapper
      scrollable
      onRefresh={() => loadSummary(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Daily Operational Summary Navy Card */}
      <AppCard variant="navyHero" style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroEyebrow}>DAILY OPERATIONAL SUMMARY</Text>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {adminUser?.name || 'Operations Admin'}
            </Text>
            <Text style={styles.heroSubtitle}>
              {summary.dailySummary.dateLabel} · {adminUser?.department || 'Field Dispatch'}
            </Text>
          </View>
          <View style={styles.slaBadge}>
            <Text style={styles.slaValue}>{summary.dailySummary.slaCompliancePct}%</Text>
            <Text style={styles.slaLabel}>SLA Met</Text>
          </View>
        </View>

        <View style={styles.dailyGrid}>
          <View style={styles.dailyStat}>
            <Text style={styles.dailyValue}>{summary.dailySummary.raisedToday}</Text>
            <Text style={styles.dailyLabel}>Raised Today</Text>
          </View>
          <View style={styles.dailyDivider} />
          <View style={styles.dailyStat}>
            <Text style={styles.dailyValue}>{summary.dailySummary.resolvedToday}</Text>
            <Text style={styles.dailyLabel}>Resolved</Text>
          </View>
          <View style={styles.dailyDivider} />
          <View style={styles.dailyStat}>
            <Text style={styles.dailyValue}>{summary.dailySummary.activeSiteVisits}</Text>
            <Text style={styles.dailyLabel}>Site Visits</Text>
          </View>
          <View style={styles.dailyDivider} />
          <View style={styles.dailyStat}>
            <Text style={styles.dailyValue}>{summary.dailySummary.newLeadsToday}</Text>
            <Text style={styles.dailyLabel}>New Leads</Text>
          </View>
        </View>
      </AppCard>

      {/* 2. Service Tickets KPI Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Service Tickets</Text>
        <TouchableOpacity
          onPress={() => router.push('/(admin)/tickets' as any)}
          style={styles.sectionAction}
          accessibilityRole="button"
        >
          <Text style={styles.sectionActionText}>Manage All</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      <View style={styles.kpiGrid}>
        {ticketKpis.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.kpiCard}
            activeOpacity={0.78}
            onPress={() =>
              router.push({
                pathname: '/(admin)/tickets',
                params: { status: item.statusParam },
              } as any)
            }
            accessibilityRole="button"
            accessibilityLabel={`${item.label}: ${item.value}`}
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

      {/* 3. Technician Availability & Customer Leads Row */}
      <View style={styles.twoColRow}>
        <AppCard
          variant="elevated"
          style={styles.halfCard}
          onPress={() => router.push('/(admin)/technicians' as any)}
        >
          <View style={styles.halfCardHeader}>
            <View style={[styles.smallIconCircle, { backgroundColor: colors.navy[50] }]}>
              <Ionicons name="construct-outline" size={16} color={colors.navy[800]} />
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.text.muted} />
          </View>
          <Text style={styles.halfCardValue}>{summary.totalTechnicians}</Text>
          <Text style={styles.halfCardTitle}>Technicians</Text>
          <Text style={styles.halfCardMeta}>
            {summary.availableTechnicians} avail · {summary.onSiteTechnicians} on site
          </Text>
        </AppCard>

        <AppCard
          variant="elevated"
          style={styles.halfCard}
          onPress={() =>
            router.push({
              pathname: '/(admin)/leads',
              params: { status: 'NEW' },
            } as any)
          }
        >
          <View style={styles.halfCardHeader}>
            <View style={[styles.smallIconCircle, { backgroundColor: colors.gold[100] }]}>
              <Ionicons name="sparkles-outline" size={16} color={colors.gold[700]} />
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.text.muted} />
          </View>
          <Text style={styles.halfCardValue}>{summary.newLeadsCount}</Text>
          <Text style={styles.halfCardTitle}>New Leads</Text>
          <Text style={styles.halfCardMeta}>
            {summary.activePipelineLeads} active in pipeline
          </Text>
        </AppCard>
      </View>

      {/* 4. Dedicated Modules Navigation */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Operations Modules</Text>
      </View>

      <AppCard variant="elevated" style={styles.modulesCard}>
        {moduleLinks.map((mod, index) => (
          <TouchableOpacity
            key={mod.title}
            style={[
              styles.moduleRow,
              index < moduleLinks.length - 1 && styles.moduleRowBorder,
            ]}
            activeOpacity={0.75}
            onPress={() => router.push(mod.route as any)}
            accessibilityRole="button"
          >
            <View style={styles.moduleIconWrap}>
              <Ionicons name={mod.icon} size={18} color={colors.navy[800]} />
            </View>
            <View style={styles.moduleTextCol}>
              <Text style={styles.moduleTitle}>{mod.title}</Text>
              <Text style={styles.moduleSubtitle}>{mod.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
          </TouchableOpacity>
        ))}
      </AppCard>

      {/* 5. Recent Service Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Service Activity</Text>
        <TouchableOpacity
          onPress={() => router.push('/(admin)/tickets' as any)}
          style={styles.sectionAction}
          accessibilityRole="button"
        >
          <Text style={styles.sectionActionText}>View Tickets</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.gold[700]} />
        </TouchableOpacity>
      </View>

      <AppCard variant="elevated" style={styles.activityCard}>
        {summary.recentActivity.map((act, index) => (
          <TouchableOpacity
            key={act.id}
            style={[
              styles.activityRow,
              index < summary.recentActivity.length - 1 && styles.activityRowBorder,
            ]}
            activeOpacity={0.75}
            onPress={() => router.push(act.targetRoute as any)}
            accessibilityRole="button"
          >
            <View
              style={[
                styles.activityDotWrap,
                {
                  backgroundColor:
                    act.type === 'LEAD' ? colors.gold[100] : colors.navy[50],
                },
              ]}
            >
              <Ionicons
                name={act.type === 'LEAD' ? 'trending-up-outline' : 'receipt-outline'}
                size={15}
                color={act.type === 'LEAD' ? colors.gold[700] : colors.navy[800]}
              />
            </View>
            <View style={styles.activityTextCol}>
              <Text style={styles.activityTitle} numberOfLines={1}>
                {act.title}
              </Text>
              <Text style={styles.activitySubtitle} numberOfLines={1}>
                {act.subtitle}
              </Text>
            </View>
            <Text style={styles.activityTime}>{formatRelativeTime(act.timestamp)}</Text>
          </TouchableOpacity>
        ))}
      </AppCard>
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
    marginBottom: spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  heroTextCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold[300],
    letterSpacing: 1,
    marginBottom: 3,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: -0.2,
  },
  heroSubtitle: {
    fontSize: 12,
    color: colors.navy[200],
    marginTop: 2,
  },
  slaBadge: {
    backgroundColor: 'rgba(221, 167, 70, 0.16)',
    borderWidth: 1,
    borderColor: colors.gold[500],
    borderRadius: borderRadius.medium,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  slaValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.gold[300],
  },
  slaLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: colors.white,
    textTransform: 'uppercase',
  },
  dailyGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[900],
    borderRadius: borderRadius.medium,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  dailyStat: {
    flex: 1,
    alignItems: 'center',
  },
  dailyValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.white,
  },
  dailyLabel: {
    fontSize: 10,
    color: colors.navy[200],
    marginTop: 2,
  },
  dailyDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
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
    letterSpacing: -0.2,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  sectionActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.gold[700],
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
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
    fontSize: 11,
    color: colors.text.muted,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  halfCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  halfCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  smallIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halfCardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.navy[800],
  },
  halfCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text.primary,
    marginTop: 1,
  },
  halfCardMeta: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 3,
  },
  modulesCard: {
    padding: 0,
    borderRadius: borderRadius.large,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
  },
  moduleRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  moduleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  moduleTextCol: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navy[800],
  },
  moduleSubtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  activityCard: {
    padding: 0,
    borderRadius: borderRadius.large,
    overflow: 'hidden',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  activityRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  activityDotWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  activityTextCol: {
    flex: 1,
    marginRight: spacing.xs,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.primary,
  },
  activitySubtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  activityTime: {
    fontSize: 10.5,
    color: colors.text.muted,
  },
});
