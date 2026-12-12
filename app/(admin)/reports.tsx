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
import { adminService } from '../../services/admin/adminService';
import { AdminReportsData, ReportPeriod } from '../../types/admin';
import { formatCurrencyInr } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

const PERIOD_OPTIONS: { label: string; value: ReportPeriod }[] = [
  { label: 'Today', value: 'TODAY' },
  { label: 'Last 7 Days', value: '7D' },
  { label: 'Last 30 Days', value: '30D' },
];

export default function AdminReportsScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<ReportPeriod>('7D');
  const [reports, setReports] = useState<AdminReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadReports = useCallback(
    async (selectedPeriod: ReportPeriod, refresh = false) => {
      if (refresh) setIsRefreshing(true);
      setError(false);
      try {
        const data = await adminService.getReports(selectedPeriod);
        setReports(data);
      } catch {
        setError(true);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    adminService
      .getReports(period)
      .then((data) => {
        if (active) {
          setReports(data);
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
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      adminService
        .getReports(period)
        .then(setReports)
        .catch(() => {});
    }, [period])
  );

  if (isLoading && !reports) {
    return <LoadingView message="Generating operational reports..." color="navy" />;
  }

  if (error && !reports) {
    return (
      <ErrorView
        message="Unable to load reports and analytics."
        onRetry={() => loadReports(period, false)}
      />
    );
  }

  if (!reports) return null;

  const { operationalStats, salesSummary } = reports;

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadReports(period, true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Bar */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.navy[800]} />
        </TouchableOpacity>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle}>Reports & Analytics</Text>
          <Text style={styles.headerSubtitle}>
            Service, technician & sales performance summaries
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* Period Filter */}
        <View style={styles.periodBar}>
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.periodBtn, active && styles.periodBtnActive]}
                onPress={() => setPeriod(opt.value)}
                activeOpacity={0.75}
              >
                <Text
                  style={[styles.periodText, active && styles.periodTextActive]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 1. Operational Statistics */}
        <Text style={styles.sectionTitle}>
          Operational Statistics ({reports.periodLabel})
        </Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{operationalStats.slaCompliancePct}%</Text>
            <Text style={styles.statLabel}>SLA Compliance</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {operationalStats.avgResolutionHours}h
            </Text>
            <Text style={styles.statLabel}>Avg Resolution</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {operationalStats.firstVisitFixRatePct}%
            </Text>
            <Text style={styles.statLabel}>First-Visit Fix</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: colors.gold[700] }]}>
              {operationalStats.customerSatisfactionAvg.toFixed(1)} ★
            </Text>
            <Text style={styles.statLabel}>CSAT Score</Text>
          </View>
        </View>

        {/* 2. Daily Service Reports */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="calendar-outline" size={17} color={colors.navy[800]} />
            <Text style={styles.cardTitle}>Daily Service Reports</Text>
          </View>

          <View style={styles.tableHeader}>
            <Text style={[styles.tableColLabel, { flex: 1.6 }]}>Period</Text>
            <Text style={styles.tableColLabel}>Raised</Text>
            <Text style={styles.tableColLabel}>Resolved</Text>
            <Text style={styles.tableColLabel}>Visits</Text>
          </View>

          {reports.dailyServiceReports.map((row, idx) => (
            <View
              key={row.dateLabel}
              style={[
                styles.tableRow,
                idx < reports.dailyServiceReports.length - 1 && styles.tableRowBorder,
              ]}
            >
              <Text style={[styles.tableCellText, { flex: 1.6, fontWeight: '600' }]}>
                {row.dateLabel}
              </Text>
              <Text style={styles.tableCellValue}>{row.raised}</Text>
              <Text style={[styles.tableCellValue, { color: colors.feedback.success }]}>
                {row.resolved}
              </Text>
              <Text style={styles.tableCellValue}>{row.siteVisits}</Text>
            </View>
          ))}
        </AppCard>

        {/* 3. Ticket Resolution Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="receipt-outline" size={17} color={colors.navy[800]} />
            <Text style={styles.cardTitle}>Ticket Resolution Summary</Text>
          </View>

          {reports.ticketStatusBreakdown.map((item) => (
            <View key={item.status} style={styles.barItem}>
              <View style={styles.barTopRow}>
                <Text style={styles.barLabel}>{item.label}</Text>
                <Text style={styles.barValue}>
                  {item.count} ({item.percentage}%)
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${item.percentage}%`,
                      backgroundColor:
                        item.status === 'RESOLVED' || item.status === 'CLOSED'
                          ? colors.feedback.success
                          : item.status === 'IN_PROGRESS'
                            ? colors.gold[500]
                            : colors.navy[800],
                    },
                  ]}
                />
              </View>
            </View>
          ))}

          <View style={styles.categoryWrap}>
            <Text style={styles.subHeading}>Top Issue Categories</Text>
            <View style={styles.categoryChips}>
              {reports.ticketCategoryBreakdown.map((cat) => (
                <View key={cat.category} style={styles.catChip}>
                  <Text style={styles.catChipLabel}>{cat.label}</Text>
                  <Text style={styles.catChipCount}>{cat.count}</Text>
                </View>
              ))}
            </View>
          </View>
        </AppCard>

        {/* 4. Technician Performance Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="construct-outline" size={17} color={colors.navy[800]} />
            <Text style={styles.cardTitle}>Technician Performance</Text>
          </View>

          {reports.technicianPerformance.map((tech, idx) => (
            <TouchableOpacity
              key={tech.id}
              style={[
                styles.techPerfRow,
                idx < reports.technicianPerformance.length - 1 &&
                  styles.tableRowBorder,
              ]}
              onPress={() => router.push(`/(admin)/technicians/${tech.id}` as any)}
              activeOpacity={0.75}
            >
              <View style={styles.techPerfInfo}>
                <Text style={styles.techPerfName}>{tech.name}</Text>
                <Text style={styles.techPerfZone} numberOfLines={1}>
                  {tech.zone}
                </Text>
              </View>
              <View style={styles.techPerfStats}>
                <Text style={styles.techPerfMain}>
                  {tech.completed} done · {tech.active} active
                </Text>
                <Text style={styles.techPerfSub}>
                  {tech.avgHours}h avg · {tech.rating.toFixed(1)} ★
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </AppCard>

        {/* 5. Sales Lead Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Ionicons name="trending-up-outline" size={17} color={colors.navy[800]} />
            <Text style={styles.cardTitle}>Sales Lead Summary</Text>
          </View>

          <View style={styles.salesTopGrid}>
            <View style={styles.salesMetric}>
              <Text style={styles.salesMetricVal}>
                {formatCurrencyInr(salesSummary.pipelineValueInr)}
              </Text>
              <Text style={styles.salesMetricKey}>Open Pipeline</Text>
            </View>
            <View style={styles.salesMetric}>
              <Text
                style={[styles.salesMetricVal, { color: colors.feedback.success }]}
              >
                {formatCurrencyInr(salesSummary.convertedValueInr)}
              </Text>
              <Text style={styles.salesMetricKey}>Converted Value</Text>
            </View>
            <View style={styles.salesMetric}>
              <Text style={styles.salesMetricVal}>
                {salesSummary.conversionRatePct}%
              </Text>
              <Text style={styles.salesMetricKey}>Conv. Rate</Text>
            </View>
          </View>

          <View style={styles.leadStagesWrap}>
            {salesSummary.byStatus.map((item) => (
              <View key={item.status} style={styles.leadStageRow}>
                <Text style={styles.leadStageLabel}>{item.label}</Text>
                <Text style={styles.leadStageCount}>{item.count}</Text>
              </View>
            ))}
          </View>
        </AppCard>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing['4xl'],
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
    marginRight: spacing.sm,
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
  },
  body: {
    padding: spacing.md,
  },
  periodBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border.default,
    marginBottom: spacing.md,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: borderRadius.small,
    alignItems: 'center',
  },
  periodBtnActive: {
    backgroundColor: colors.navy[800],
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  periodTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs + 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.md,
  },
  statValue: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.navy[800],
  },
  statLabel: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm + 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
  },
  tableColLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.secondary,
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  tableCellText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.text.primary,
  },
  tableCellValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
    textAlign: 'right',
  },
  barItem: {
    marginBottom: spacing.sm,
  },
  barTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  barValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.surfaceSubtle,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryWrap: {
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  categoryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catChipLabel: {
    fontSize: 11.5,
    color: colors.text.primary,
    fontWeight: '600',
  },
  catChipCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techPerfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: spacing.sm,
  },
  techPerfInfo: {
    flex: 1,
  },
  techPerfName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techPerfZone: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 1,
  },
  techPerfStats: {
    alignItems: 'flex-end',
  },
  techPerfMain: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text.primary,
  },
  techPerfSub: {
    fontSize: 11,
    color: colors.gold[700],
    fontWeight: '600',
    marginTop: 1,
  },
  salesTopGrid: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
  },
  salesMetric: {
    flex: 1,
    alignItems: 'center',
  },
  salesMetricVal: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy[800],
  },
  salesMetricKey: {
    fontSize: 10.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  leadStagesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  leadStageRow: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.small,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  leadStageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  leadStageCount: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.navy[800],
  },
});
