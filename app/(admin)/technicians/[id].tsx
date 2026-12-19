import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ScrollView,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { OperationalSubHeader } from '../../../components/common/OperationalDashboard';
import { AppCard } from '../../../components/ui/AppCard';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { AppBadge } from '../../../components/ui/AppBadge';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { AdminTicketRowCard } from '../../../components/admin/AdminTicketRowCard';
import { adminService } from '../../../services/admin/adminService';
import {
  AdminTechnician,
  AdminTicket,
  DailyWorkReport,
  DailyWorkReportStatus,
} from '../../../types/admin';
import {
  formatDate,
  getTechnicianAvailabilityMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const REPORT_BADGE_MAP: Record<
  DailyWorkReportStatus,
  { label: string; variant: 'success' | 'primary' | 'warning' }
> = {
  COMPLETED: { label: 'Completed', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'primary' },
  FOLLOW_UP_REQUIRED: { label: 'Follow-Up', variant: 'warning' },
};

export default function AdminTechnicianDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [technician, setTechnician] = useState<AdminTechnician | null>(null);
  const [assignedTickets, setAssignedTickets] = useState<AdminTicket[]>([]);
  const [workReports, setWorkReports] = useState<DailyWorkReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadData = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      setError(null);
      try {
        const res = await adminService.getTechnicianById(id);
        setTechnician(res.technician);
        setAssignedTickets(res.assignedTickets);
        setWorkReports(res.workReports);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load technician profile'
        );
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
    adminService
      .getTechnicianById(id)
      .then((res) => {
        if (active) {
          setTechnician(res.technician);
          setAssignedTickets(res.assignedTickets);
          setWorkReports(res.workReports);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load technician profile'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading && !technician) {
    return <LoadingView message="Loading technician profile..." color="navy" />;
  }

  if (error || !technician) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Technician Profile',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Technician not found.'}
          onRetry={() => loadData(false)}
        />
      </ScreenWrapper>
    );
  }

  const availMeta = getTechnicianAvailabilityMeta(technician.availability);

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadData(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Bar */}
      <OperationalSubHeader
        eyebrow="Technician Profile"
        title={technician.name}
        onBack={() => router.back()}
        rightContent={<AdminTokenPill token={availMeta} size="md" />}
      />

      <View style={styles.body}>
        {/* 1. Profile & Contact Card */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.profileRow}>
            <AppAvatar
              name={technician.name}
              url={technician.avatarUrl}
              size={60}
              variant="navy"
            />
            <View style={styles.profileInfo}>
              <Text style={styles.techName}>{technician.name}</Text>
              <Text style={styles.techSpec}>
                {technician.specialization || 'Solar PV Specialist'}
              </Text>
              <Text style={styles.techZone}>{technician.serviceZone}</Text>
            </View>
          </View>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`tel:${technician.phoneNumber}`)}
            >
              <Ionicons name="call-outline" size={15} color={colors.navy[800]} />
              <Text style={styles.contactText}>{technician.phoneNumber}</Text>
            </TouchableOpacity>
            {technician.email ? (
              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => Linking.openURL(`mailto:${technician.email}`)}
              >
                <Ionicons name="mail-outline" size={15} color={colors.navy[800]} />
                <Text style={styles.contactText} numberOfLines={1}>
                  {technician.email}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </AppCard>

        {/* 2. Workload & Performance Metrics */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {technician.activeTicketsCount}/{technician.maxCapacity}
            </Text>
            <Text style={styles.metricLabel}>Active Load</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricValue, { color: colors.feedback.success }]}>
              {technician.completedJobsCount}
            </Text>
            <Text style={styles.metricLabel}>Completed</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricValue, { color: colors.gold[700] }]}>
              {technician.rating?.toFixed(1) || '4.7'}
            </Text>
            <Text style={styles.metricLabel}>Avg Rating</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{technician.avgResolutionHours}h</Text>
            <Text style={styles.metricLabel}>Avg Time</Text>
          </View>
        </View>

        {/* 3. Assigned Service Tickets */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Assigned Jobs ({assignedTickets.length})
          </Text>
        </View>

        {assignedTickets.length > 0 ? (
          assignedTickets.map((ticket) => (
            <AdminTicketRowCard
              key={ticket.id}
              ticket={ticket}
              onPress={() => router.push(`/(admin)/tickets/${ticket.id}` as any)}
            />
          ))
        ) : (
          <AppCard variant="outlined" style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No tickets currently assigned to this technician.
            </Text>
          </AppCard>
        )}

        {/* 4. Daily Reports */}
        <View style={[styles.sectionHeader, { marginTop: spacing.sm }]}>
          <Text style={styles.sectionTitle}>
            Daily Reports ({workReports.length})
          </Text>
        </View>

        {workReports.length > 0 ? (
          workReports.map((report) => {
            const statusCfg =
              REPORT_BADGE_MAP[report.status] || REPORT_BADGE_MAP.COMPLETED;
            return (
              <AppCard key={report.id} variant="elevated" style={styles.reportCard}>
                <View style={styles.reportTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reportDate}>{formatDate(report.date)}</Text>
                    <Text style={styles.reportLocation}>
                      {report.ticketNumber ? `#${report.ticketNumber} · ` : ''}
                      {report.customerName || report.location}
                    </Text>
                  </View>
                  <AppBadge label={statusCfg.label} variant={statusCfg.variant} />
                </View>

                <Text style={styles.reportSummary}>{report.summary}</Text>

                {report.pendingWork ? (
                  <View style={styles.reportExtraBox}>
                    <Text style={styles.reportExtraLabel}>Pending Work</Text>
                    <Text style={styles.reportExtraText}>{report.pendingWork}</Text>
                  </View>
                ) : null}

                {report.problemsEncountered ? (
                  <View style={styles.reportExtraBox}>
                    <Text style={styles.reportExtraLabel}>Issues Found</Text>
                    <Text style={styles.reportExtraText}>
                      {report.problemsEncountered}
                    </Text>
                  </View>
                ) : null}

                {report.additionalNotes ? (
                  <View style={styles.reportExtraBox}>
                    <Text style={styles.reportExtraLabel}>Additional Notes</Text>
                    <Text style={styles.reportExtraText}>{report.additionalNotes}</Text>
                  </View>
                ) : null}

                {report.attachments && report.attachments.length > 0 ? (
                  <View style={styles.reportPhotosSection}>
                    <Text style={styles.reportPhotosLabel}>
                      Attached Photos ({report.attachments.length})
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.reportPhotosRow}
                    >
                      {report.attachments.map((att) => (
                        <TouchableOpacity
                          key={att.id}
                          style={styles.reportPhotoThumbWrap}
                          onPress={() => setPreviewUri(att.uri)}
                          activeOpacity={0.85}
                        >
                          <Image
                            source={{ uri: att.uri }}
                            style={styles.reportPhotoThumb}
                            contentFit="cover"
                          />
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                <View style={styles.reportFooter}>
                  <View style={styles.reportMeta}>
                    <Ionicons
                      name="time-outline"
                      size={13}
                      color={colors.text.muted}
                    />
                    <Text style={styles.reportMetaText}>
                      {report.hoursSpent.toFixed(1)} hrs logged
                      {typeof report.totalJobsCompleted === 'number'
                        ? ` · ${report.totalJobsCompleted} job${report.totalJobsCompleted === 1 ? '' : 's'} done`
                        : ''}
                    </Text>
                  </View>
                  {report.ticketId ? (
                    <TouchableOpacity
                      onPress={() =>
                        router.push(`/(admin)/tickets/${report.ticketId}` as any)
                      }
                    >
                      <Text style={styles.viewTicketLink}>View Ticket →</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </AppCard>
            );
          })
        ) : (
          <AppCard variant="outlined" style={styles.emptyCard}>
            <Text style={styles.emptyText}>No daily reports submitted yet.</Text>
          </AppCard>
        )}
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
    marginRight: spacing.xs,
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  techName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techSpec: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: 2,
  },
  techZone: {
    fontSize: 12,
    color: colors.text.muted,
    marginTop: 2,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.small,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  contactText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.lg,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.navy[800],
  },
  metricLabel: {
    fontSize: 10.5,
    color: colors.text.secondary,
    marginTop: 2,
    textAlign: 'center',
  },
  sectionHeader: {
    marginBottom: spacing.xs + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  emptyCard: {
    padding: spacing.md,
    borderRadius: borderRadius.medium,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
  reportCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.sm + 2,
  },
  reportTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  reportDate: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.gold[700],
  },
  reportLocation: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginTop: 1,
  },
  reportSummary: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  reportMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reportMetaText: {
    fontSize: 11.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  viewTicketLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
  reportExtraBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.small,
    padding: spacing.xs + 2,
    marginBottom: spacing.xs + 2,
  },
  reportExtraLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.text.secondary,
    marginBottom: 2,
  },
  reportExtraText: {
    fontSize: 12,
    color: colors.text.primary,
    lineHeight: 17,
  },
  reportPhotosSection: {
    marginBottom: spacing.sm,
  },
  reportPhotosLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 6,
  },
  reportPhotosRow: {
    gap: spacing.xs,
  },
  reportPhotoThumbWrap: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.small,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  reportPhotoThumb: {
    width: '100%',
    height: '100%',
  },
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 17, 38, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  photoModalClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  photoModalFull: {
    width: '100%',
    height: '75%',
  },
});
