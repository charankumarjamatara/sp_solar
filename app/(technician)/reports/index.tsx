import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppBadge } from '../../../components/ui/AppBadge';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTechnicianReports } from '../../../hooks/useTechnician';
import { TechnicianReportStatus } from '../../../types/technician';
import { formatDate, formatRelativeTime } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const REPORT_STATUS_MAP: Record<
  TechnicianReportStatus,
  { label: string; variant: 'success' | 'primary' | 'warning' }
> = {
  COMPLETED: { label: 'Completed', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'primary' },
  FOLLOW_UP_REQUIRED: { label: 'Follow-Up', variant: 'warning' },
};

export default function TechnicianReportsListScreen() {
  const router = useRouter();
  const { reports, isLoading, isRefreshing, error, refresh } =
    useTechnicianReports();

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  const totals = useMemo(() => {
    const totalJobs = reports.reduce((sum, r) => sum + r.totalJobsCompleted, 0);
    const totalHours = reports.reduce((sum, r) => sum + (r.hoursSpent || 0), 0);
    return { totalJobs, totalHours };
  }, [reports]);

  if (isLoading && reports.length === 0) {
    return <LoadingView message="Loading daily work reports..." color="navy" />;
  }

  if (error && reports.length === 0) {
    return (
      <ErrorView
        message={error || 'Unable to load daily work reports.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Daily Work Reports</Text>
          <Text style={styles.pageSubtitle}>
            Submit daily site summaries and review past submissions.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => router.push('/(technician)/reports/new' as any)}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={16} color={colors.navy[900]} />
          <Text style={styles.newBtnText}>New Report</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryStrip}>
        <View style={styles.summaryCell}>
          <Text style={styles.summaryVal}>{reports.length}</Text>
          <Text style={styles.summaryLabel}>Reports</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCell}>
          <Text style={[styles.summaryVal, { color: colors.feedback.success }]}>
            {totals.totalJobs}
          </Text>
          <Text style={styles.summaryLabel}>Jobs Completed</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCell}>
          <Text style={styles.summaryVal}>{totals.totalHours.toFixed(1)}h</Text>
          <Text style={styles.summaryLabel}>Hours Logged</Text>
        </View>
      </View>
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const badgeCfg =
            REPORT_STATUS_MAP[item.status] || REPORT_STATUS_MAP.COMPLETED;
          return (
            <AppCard
              variant="elevated"
              style={styles.card}
              onPress={() => router.push(`/(technician)/reports/${item.id}` as any)}
            >
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.reportDate}>{formatDate(item.date)}</Text>
                  <Text style={styles.ticketListText} numberOfLines={1}>
                    {item.ticketNumbers.length > 0
                      ? `Tickets: ${item.ticketNumbers.map((n) => `#${n}`).join(', ')}`
                      : 'General Field Operations'}
                  </Text>
                </View>
                <AppBadge label={badgeCfg.label} variant={badgeCfg.variant} />
              </View>

              <Text style={styles.workSummary} numberOfLines={2}>
                {item.workCompleted}
              </Text>

              <View style={styles.footerRow}>
                <Text style={styles.footerMeta}>
                  {item.totalJobsCompleted} job{item.totalJobsCompleted === 1 ? '' : 's'} completed
                  {item.hoursSpent ? ` · ${item.hoursSpent.toFixed(1)} hrs` : ''}
                </Text>
                <View style={styles.viewMore}>
                  <Text style={styles.viewMoreText}>
                    {formatRelativeTime(item.submittedAt)}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={colors.navy[800]}
                  />
                </View>
              </View>
            </AppCard>
          );
        }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="No Daily Reports Yet"
            description="Submit your end-of-day report to log completed jobs, pending items, and field issues."
            actionTitle="Submit Daily Report"
            onAction={() => router.push('/(technician)/reports/new' as any)}
          />
        }
        contentContainerStyle={styles.listContent}
        refreshing={isRefreshing}
        onRefresh={() => refresh(true)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing['4xl'],
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm + 2,
  },
  titleCol: {
    flex: 1,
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
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold[500],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  newBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[900],
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: 10,
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.navy[800],
  },
  summaryLabel: {
    fontSize: 10.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  summaryDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border.subtle,
  },
  card: {
    marginBottom: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  reportDate: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  ticketListText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 2,
  },
  workSummary: {
    fontSize: 12.5,
    color: colors.text.primary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  footerMeta: {
    fontSize: 11.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  viewMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewMoreText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
});
