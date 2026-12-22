import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { FieldSubHeader } from '../../../components/field';
import { AppCard } from '../../../components/ui/AppCard';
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

export default function TechnicianReportDetailScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const router = useRouter();

  const [report, setReport] = useState<TechnicianDailyReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadReport = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      try {
        const data = await technicianService.getDailyReportById(id);
        setReport(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load report.');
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
          setError(
            err instanceof Error ? err.message : 'Unable to load report.'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleBack = () => {
    if (from === 'home') {
      router.navigate('/(technician)' as any);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(technician)/reports' as any);
    }
  };

  if (isLoading && !report) {
    return <LoadingView message="Loading report details..." color="navy" />;
  }

  if (error || !report) {
    return (
      <ScreenWrapper disableContentPadding>
        <FieldSubHeader title="Daily Report" onBack={handleBack} />
        <View style={styles.body}>
          <ErrorView
            message={error || 'Report not found.'}
            onRetry={() => loadReport(false)}
          />
        </View>
      </ScreenWrapper>
    );
  }

  const statusCfg =
    REPORT_STATUS_META[report.status] || REPORT_STATUS_META.COMPLETED;
  const hasPendingOrChallenges = Boolean(
    report.pendingWork || report.problemsEncountered
  );

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadReport(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Report Date & Header */}
      <FieldSubHeader
        eyebrow="Daily Report"
        title={formatDate(report.date)}
        onBack={handleBack}
        rightContent={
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
        }
      />

      <View style={styles.body}>
        {/* 2. Work Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Work Summary</Text>
          <Text style={styles.summaryBody}>{report.workCompleted}</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Jobs Completed</Text>
              <Text style={styles.metaValue}>{report.totalJobsCompleted}</Text>
            </View>
            {report.hoursSpent !== undefined ? (
              <View style={[styles.metaRow, styles.metaRowLast]}>
                <Text style={styles.metaLabel}>Hours Worked</Text>
                <Text style={styles.metaValue}>
                  {report.hoursSpent.toFixed(1)} hrs
                </Text>
              </View>
            ) : null}
          </View>
        </AppCard>

        {/* 3. Jobs Handled */}
        {report.ticketNumbers.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Jobs Handled</Text>
            <View style={styles.ticketsWrap}>
              {report.ticketNumbers.map((num, idx) => {
                const ticketId = report.ticketIds[idx];
                return (
                  <TouchableOpacity
                    key={`${num}_${idx}`}
                    style={styles.ticketBadge}
                    onPress={() => {
                      if (ticketId) {
                        router.push({
                          pathname: '/(technician)/jobs/[id]',
                          params: {
                            id: ticketId,
                            from: 'report',
                            fromReportId: report.id,
                          },
                        } as any);
                      }
                    }}
                    disabled={!ticketId}
                    accessibilityRole="button"
                  >
                    <Text style={styles.ticketBadgeText}>#{num}</Text>
                    {ticketId ? (
                      <Ionicons
                        name="chevron-forward"
                        size={13}
                        color={colors.navy[800]}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </AppCard>
        ) : null}

        {/* 4. Pending Work & Challenges */}
        {hasPendingOrChallenges ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Pending Work & Challenges</Text>

            {report.pendingWork ? (
              <View
                style={[
                  styles.detailBlock,
                  !report.problemsEncountered && { marginBottom: 0 },
                ]}
              >
                <Text style={styles.detailLabel}>Pending Work</Text>
                <Text style={styles.detailBody}>{report.pendingWork}</Text>
              </View>
            ) : null}

            {report.problemsEncountered ? (
              <View style={[styles.detailBlock, { marginBottom: 0 }]}>
                <Text style={styles.detailLabel}>Problems / Challenges</Text>
                <Text style={styles.detailBody}>
                  {report.problemsEncountered}
                </Text>
              </View>
            ) : null}
          </AppCard>
        ) : null}

        {/* 5. Additional Remarks */}
        {report.additionalNotes ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Additional Remarks</Text>
            <Text style={styles.detailBody}>{report.additionalNotes}</Text>
          </AppCard>
        ) : null}

        {/* Attached Photos (if present) */}
        {report.attachments && report.attachments.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>
              Attached Photos ({report.attachments.length})
            </Text>
            <View style={styles.photosGrid}>
              {report.attachments.map((att) => (
                <TouchableOpacity
                  key={att.id}
                  style={styles.photoThumbWrap}
                  onPress={() => setPreviewUri(att.uri)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Preview attached report photo"
                >
                  <Image
                    source={{ uri: att.uri }}
                    style={styles.photoThumb}
                    contentFit="cover"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </AppCard>
        ) : null}

        {/* 6. Submission Information */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Submission Information</Text>
          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Submitted By</Text>
              <Text style={styles.metaValue}>{report.technicianName}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Report Date</Text>
              <Text style={styles.metaValue}>{formatDate(report.date)}</Text>
            </View>
            <View style={[styles.metaRow, styles.metaRowLast]}>
              <Text style={styles.metaLabel}>Submitted At</Text>
              <Text style={styles.metaValue}>
                {formatDateTime(report.submittedAt)}
              </Text>
            </View>
          </View>
        </AppCard>
      </View>

      <Modal
        visible={Boolean(previewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={styles.photoModalOverlay}>
          <TouchableOpacity
            style={styles.photoModalClose}
            onPress={() => setPreviewUri(null)}
            accessibilityRole="button"
            accessibilityLabel="Close photo preview"
          >
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.photoModalFull}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing['4xl'],
    backgroundColor: colors.background,
  },
  body: {
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.md,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    padding: fieldLayout.cardPadding,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    marginBottom: spacing.md,
    ...fieldCardShadow,
  },
  sectionTitle: {
    ...fieldTypography.sectionTitle,
    color: colors.navy[800],
    marginBottom: spacing.sm,
  },
  summaryBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text.primary,
    marginBottom: spacing.sm + 2,
  },
  metaList: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: spacing.md,
  },
  metaRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  metaLabel: {
    fontSize: 12.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  metaValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
  },
  ticketsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  ticketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
  },
  ticketBadgeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  detailBlock: {
    marginBottom: spacing.sm + 2,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: 4,
  },
  detailBody: {
    fontSize: 13.5,
    color: colors.text.primary,
    lineHeight: 20,
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  photoThumbWrap: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 17, 38, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  photoModalClose: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  photoModalFull: {
    width: '100%',
    height: '75%',
  },
});
