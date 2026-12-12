import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppBadge } from '../../../components/ui/AppBadge';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { technicianService } from '../../../services/technician/technicianService';
import {
  TechnicianDailyReport,
  TechnicianReportStatus,
} from '../../../types/technician';
import { formatDate, formatDateTime } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const STATUS_BADGE_MAP: Record<
  TechnicianReportStatus,
  { label: string; variant: 'success' | 'primary' | 'warning' }
> = {
  COMPLETED: { label: 'Completed', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'primary' },
  FOLLOW_UP_REQUIRED: { label: 'Follow-Up', variant: 'warning' },
};

export default function TechnicianReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [report, setReport] = useState<TechnicianDailyReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      try {
        const data = await technicianService.getDailyReportById(id);
        setReport(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load report');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    technicianService
      .getDailyReportById(id)
      .then((data) => {
        if (active) {
          setReport(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load report');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading && !report) {
    return <LoadingView message="Loading report details..." color="navy" />;
  }

  if (error || !report) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Daily Work Report',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Report not found.'}
          onRetry={() => loadReport(false)}
        />
      </ScreenWrapper>
    );
  }

  const badgeCfg = STATUS_BADGE_MAP[report.status] || STATUS_BADGE_MAP.COMPLETED;

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadReport(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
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
          <Text style={styles.headerEyebrow}>Daily Work Report</Text>
          <Text style={styles.headerTitle}>{formatDate(report.date)}</Text>
        </View>
        <AppBadge label={badgeCfg.label} variant={badgeCfg.variant} />
      </View>

      <View style={styles.body}>
        {/* Metrics Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.metricsRow}>
            <View style={styles.metricCell}>
              <Text style={styles.metricVal}>{report.totalJobsCompleted}</Text>
              <Text style={styles.metricKey}>Jobs Completed</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricCell}>
              <Text style={styles.metricVal}>
                {report.hoursSpent ? `${report.hoursSpent.toFixed(1)}h` : '—'}
              </Text>
              <Text style={styles.metricKey}>Hours Logged</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricCell}>
              <Text style={styles.metricVal}>{report.ticketNumbers.length}</Text>
              <Text style={styles.metricKey}>Linked Tickets</Text>
            </View>
          </View>
          <Text style={styles.submittedMeta}>
            Submitted on {formatDateTime(report.submittedAt)}
          </Text>
        </AppCard>

        {/* Tickets Worked On */}
        {report.ticketNumbers.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Tickets Worked On</Text>
            <View style={styles.ticketsWrap}>
              {report.ticketNumbers.map((num, idx) => {
                const ticketId = report.ticketIds[idx];
                return (
                  <TouchableOpacity
                    key={`${num}_${idx}`}
                    style={styles.ticketBadge}
                    onPress={() => {
                      if (ticketId) {
                        router.push(`/(technician)/jobs/${ticketId}` as any);
                      }
                    }}
                    disabled={!ticketId}
                  >
                    <Text style={styles.ticketBadgeText}>#{num}</Text>
                    {ticketId ? (
                      <Ionicons
                        name="arrow-forward"
                        size={12}
                        color={colors.navy[800]}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </AppCard>
        ) : null}

        {/* Work Details */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Work Completed</Text>
            <Text style={styles.detailBody}>{report.workCompleted}</Text>
          </View>

          {report.pendingWork ? (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Pending Work</Text>
              <Text style={styles.detailBody}>{report.pendingWork}</Text>
            </View>
          ) : null}

          {report.problemsEncountered ? (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Problems Encountered</Text>
              <Text style={styles.detailBody}>{report.problemsEncountered}</Text>
            </View>
          ) : null}

          {report.additionalNotes ? (
            <View style={[styles.detailBlock, { marginBottom: 0 }]}>
              <Text style={styles.detailLabel}>Additional Notes</Text>
              <Text style={styles.detailBody}>{report.additionalNotes}</Text>
            </View>
          ) : null}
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
  headerEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy[800],
  },
  body: {
    padding: spacing.md,
  },
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.navy[800],
  },
  metricKey: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.border.subtle,
  },
  submittedMeta: {
    fontSize: 11.5,
    color: colors.text.muted,
    textAlign: 'center',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.sm,
  },
  ticketsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  ticketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.navy[50],
    borderWidth: 1,
    borderColor: colors.navy[200],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  ticketBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
  detailBlock: {
    marginBottom: spacing.md,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  detailBody: {
    fontSize: 13.5,
    color: colors.text.primary,
    lineHeight: 20,
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.medium,
  },
});
