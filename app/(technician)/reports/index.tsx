import React, { useCallback } from 'react';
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
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTechnicianReports } from '../../../hooks/useTechnician';
import { TechnicianReportStatus } from '../../../types/technician';
import { formatDate } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../../constants/fieldTheme';

const REPORT_STATUS_META: Record<
  TechnicianReportStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  COMPLETED: {
    label: 'Completed',
    bg: colors.feedback.successBg,
    text: '#027A48',
    border: colors.feedback.successBorder,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: '#EFF8FF',
    text: '#175CD3',
    border: '#B2DDFF',
  },
  FOLLOW_UP_REQUIRED: {
    label: 'Follow-Up',
    bg: colors.feedback.warningBg,
    text: '#B54708',
    border: colors.feedback.warningBorder,
  },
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

  if (isLoading && reports.length === 0) {
    return <LoadingView message="Loading daily reports..." color="navy" />;
  }

  if (error && reports.length === 0) {
    return (
      <ErrorView
        message={error || 'Unable to load daily reports.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Daily Reports</Text>
          <Text style={styles.pageSubtitle}>
            Track and submit your daily work summaries.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => router.push('/(technician)/reports/new' as any)}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel="Create Report"
        >
          <Text style={styles.createBtnText}>Create Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const statusCfg =
            REPORT_STATUS_META[item.status] || REPORT_STATUS_META.COMPLETED;
          const jobsCountLabel = `${item.totalJobsCompleted} job${
            item.totalJobsCompleted === 1 ? '' : 's'
          } completed`;
          const ticketsSummary =
            item.ticketNumbers.length > 0
              ? ` · ${item.ticketNumbers.map((n) => `#${n}`).join(', ')}`
              : '';

          return (
            <AppCard
              variant="elevated"
              style={styles.card}
              onPress={() =>
                router.push(`/(technician)/reports/${item.id}` as any)
              }
            >
              <View style={styles.cardTopRow}>
                <Text style={styles.reportDate}>{formatDate(item.date)}</Text>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: statusCfg.bg,
                      borderColor: statusCfg.border,
                    },
                  ]}
                >
                  <Text style={[styles.statusText, { color: statusCfg.text }]}>
                    {statusCfg.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.workSummary} numberOfLines={2}>
                {item.workCompleted}
              </Text>

              <View style={styles.footerRow}>
                <Text style={styles.footerMeta} numberOfLines={1}>
                  {jobsCountLabel}
                  {ticketsSummary}
                </Text>

                <View style={styles.viewDetailsRow}>
                  <Text style={styles.viewDetailsText}>View Details</Text>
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
            description="Submit an end-of-day report to record completed work, pending tasks, and field observations."
            actionTitle="Create Report"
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
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: 36,
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xxs,
    marginBottom: spacing.xs,
  },
  titleCol: {
    flex: 1,
  },
  pageTitle: {
    ...fieldTypography.pageTitle,
  },
  pageSubtitle: {
    ...fieldTypography.pageSubtitle,
    marginTop: 2,
  },
  createBtn: {
    backgroundColor: colors.navy[800],
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
  },
  card: {
    marginBottom: spacing.sm + 2,
    padding: fieldLayout.cardPadding,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.xs + 2,
  },
  reportDate: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  workSummary: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    gap: 8,
  },
  footerMeta: {
    flex: 1,
    fontSize: 12,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  viewDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
});
