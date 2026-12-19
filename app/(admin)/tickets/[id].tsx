import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Modal,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { OperationalSubHeader } from '../../../components/common/OperationalDashboard';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { StatusPill } from '../../../components/ui/StatusPill';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { BeforeAfterViewer } from '../../../components/tickets/BeforeAfterViewer';
import { TicketProgressTimeline } from '../../../components/tickets/TicketProgressTimeline';
import { RatingStars } from '../../../components/feedback/RatingStars';
import { adminService } from '../../../services/admin/adminService';
import { AdminTechnician, AdminTicket } from '../../../types/admin';
import { TicketStatus } from '../../../types/ticket';
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getTechnicianAvailabilityMeta,
  getTicketCategoryLabel,
  getTicketPriorityMeta,
  getTicketStatusLabel,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const TICKET_STATUS_FLOW: TicketStatus[] = [
  'RAISED',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_ADMIN_REVIEW',
  'RESOLVED',
  'CLOSED',
];

export default function AdminTicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [ticket, setTicket] = useState<AdminTicket | null>(null);
  const [technicians, setTechnicians] = useState<AdminTechnician[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTechId, setSelectedTechId] = useState<string>('');
  const [assignNote, setAssignNote] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadData = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      setError(null);
      try {
        const [ticketData, techList] = await Promise.all([
          adminService.getTicketById(id),
          adminService.getTechnicians(),
        ]);
        setTicket(ticketData);
        setTechnicians(techList);
        if (ticketData.technician?.id) {
          setSelectedTechId(ticketData.technician.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load ticket details');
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
    Promise.all([
      adminService.getTicketById(id),
      adminService.getTechnicians(),
    ])
      .then(([ticketData, techList]) => {
        if (active) {
          setTicket(ticketData);
          setTechnicians(techList);
          if (ticketData.technician?.id) {
            setSelectedTechId(ticketData.technician.id);
          }
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load ticket details'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleAssignSubmit = async () => {
    if (!ticket || !selectedTechId) return;
    setActionError(null);
    setIsUpdating(true);
    try {
      const updated = await adminService.assignTicket(
        ticket.id,
        selectedTechId,
        assignNote
      );
      setTicket(updated);
      const refreshedTechs = await adminService.getTechnicians();
      setTechnicians(refreshedTechs);
      setShowAssignModal(false);
      setAssignNote('');
      setFeedbackBanner(
        `Assigned to ${updated.technician?.name || 'technician'} (this session)`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to assign technician'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReviewDecision = async (decision: 'APPROVE' | 'RETURN') => {
    if (!ticket || isUpdating) return;
    setActionError(null);
    if (decision === 'RETURN' && !reviewNote.trim()) {
      setActionError('Please enter a note explaining what needs to be fixed.');
      return;
    }
    setIsUpdating(true);
    try {
      const updated = await adminService.reviewSubmittedTicket(
        ticket.id,
        decision,
        reviewNote
      );
      setTicket(updated);
      setReviewNote('');
      setFeedbackBanner(
        decision === 'APPROVE'
          ? 'Work approved and ticket marked Resolved.'
          : 'Ticket returned to technician for follow-up work.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to submit review decision'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    if (!ticket || ticket.status === nextStatus || isUpdating) return;
    setActionError(null);
    setIsUpdating(true);
    try {
      const updated = await adminService.updateTicketStatus(ticket.id, nextStatus);
      setTicket(updated);
      setFeedbackBanner(
        `Status updated to ${getTicketStatusLabel(nextStatus)} (this session)`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update ticket status'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading && !ticket) {
    return <LoadingView message="Loading ticket details..." color="navy" />;
  }

  if (error || !ticket) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Ticket Details',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Ticket not found.'}
          onRetry={() => loadData(false)}
        />
      </ScreenWrapper>
    );
  }

  const priorityMeta = getTicketPriorityMeta(ticket.priority);
  const categoryLabel =
    ticket.categoryLabel || getTicketCategoryLabel(ticket.category);
  const customerImages = ticket.images.filter((img) => img.stage === 'CUSTOMER_ISSUE');
  const repairImages = ticket.images.filter(
    (img) => img.stage === 'BEFORE_REPAIR' || img.stage === 'AFTER_REPAIR'
  );

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadData(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Subheader */}
      <OperationalSubHeader
        eyebrow="Ticket Details"
        title={`#${ticket.ticketNumber}`}
        onBack={() => router.back()}
        rightContent={
          <View style={styles.headerPills}>
            <AdminTokenPill token={priorityMeta} size="sm" />
            <StatusPill status={ticket.status} size="sm" />
          </View>
        }
      />

      <View style={styles.body}>
        {feedbackBanner ? (
          <View style={styles.feedbackBanner}>
            <Ionicons name="checkmark-circle" size={16} color={colors.feedback.success} />
            <Text style={styles.feedbackBannerText}>{feedbackBanner}</Text>
            <TouchableOpacity onPress={() => setFeedbackBanner(null)}>
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {actionError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.feedback.error} />
            <Text style={styles.errorBannerText}>{actionError}</Text>
            <TouchableOpacity onPress={() => setActionError(null)}>
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Review Submitted Work Card when technician submits for Admin Review */}
        {ticket.status === 'AWAITING_ADMIN_REVIEW' ? (
          <AppCard variant="elevated" style={[styles.card, styles.reviewCard]}>
            <Text style={styles.sectionTitle}>Review Technician Work</Text>
            <Text style={styles.reviewHelpText}>
              Check the repair photos and notes below, then approve to complete this ticket or return it for fixes.
            </Text>
            <TextInput
              style={styles.reviewNoteInput}
              placeholder="Review note (required if returning work)..."
              placeholderTextColor={colors.text.muted}
              value={reviewNote}
              onChangeText={setReviewNote}
              multiline
            />
            <View style={styles.reviewBtnRow}>
              <AppButton
                title="Return to Tech"
                variant="outline"
                size="md"
                onPress={() => handleReviewDecision('RETURN')}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Approve & Complete"
                variant="primary"
                size="md"
                onPress={() => handleReviewDecision('APPROVE')}
                isLoading={isUpdating}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
            </View>
          </AppCard>
        ) : null}

        {/* 1. Issue & Installation Overview */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>{categoryLabel}</Text>
            <Text style={styles.dateMeta}>{formatDate(ticket.createdAt)}</Text>
          </View>

          <View style={styles.descBox}>
            <Text style={styles.descLabel}>Issue Description</Text>
            <Text style={styles.descText}>{ticket.description}</Text>
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>System</Text>
              <Text style={styles.metaVal} numberOfLines={1}>
                {ticket.installationName || 'Solar PV Site'}
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>Capacity</Text>
              <Text style={styles.metaVal}>
                {ticket.installationCapacityKw
                  ? `${ticket.installationCapacityKw.toFixed(1)} kW`
                  : '—'}
              </Text>
            </View>
          </View>

          <View style={[styles.metaGrid, { marginTop: spacing.xs }]}>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>Created</Text>
              <Text style={styles.metaVal}>{formatDateTime(ticket.createdAt)}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>Last Updated</Text>
              <Text style={styles.metaVal}>{formatRelativeTime(ticket.updatedAt)}</Text>
            </View>
          </View>

          {customerImages.length > 0 ? (
            <View style={styles.customerPhotosBlock}>
              <Text style={styles.subLabel}>
                Customer Uploaded Photos ({customerImages.length})
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.photosRow}>
                  {customerImages.map((img) => (
                    <TouchableOpacity
                      key={img.id}
                      onPress={() => setPreviewImageUrl(img.url)}
                      style={styles.photoThumbWrap}
                    >
                      <Image
                        source={{ uri: img.url }}
                        style={styles.photoThumb}
                        contentFit="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : null}
        </AppCard>

        {/* 2. Customer Information */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="business-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            <TouchableOpacity
              onPress={() => router.push(`/(admin)/customers/${ticket.customerId}` as any)}
              style={styles.inlineLinkBtn}
            >
              <Text style={styles.inlineLinkText}>Profile</Text>
              <Ionicons name="chevron-forward" size={13} color={colors.gold[700]} />
            </TouchableOpacity>
          </View>

          <Text style={styles.customerName}>{ticket.customerName}</Text>
          {ticket.customerCity ? (
            <Text style={styles.customerLocation}>{ticket.customerCity}</Text>
          ) : null}

          <View style={styles.contactActionsRow}>
            <TouchableOpacity
              style={styles.contactChip}
              onPress={() => Linking.openURL(`tel:${ticket.customerPhone}`)}
            >
              <Ionicons name="call-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactChipText}>{ticket.customerPhone}</Text>
            </TouchableOpacity>

            {ticket.customerEmail ? (
              <TouchableOpacity
                style={styles.contactChip}
                onPress={() => Linking.openURL(`mailto:${ticket.customerEmail}`)}
              >
                <Ionicons name="mail-outline" size={14} color={colors.navy[800]} />
                <Text style={styles.contactChipText} numberOfLines={1}>
                  {ticket.customerEmail}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </AppCard>

        {/* 3. Technician Assignment & Reassignment */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="construct-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Technician Dispatch</Text>
          </View>

          {ticket.technician ? (
            <View style={styles.assignedTechBox}>
              <AppAvatar name={ticket.technician.name} size={46} variant="navy" />
              <View style={styles.assignedTechInfo}>
                <Text style={styles.techName}>{ticket.technician.name}</Text>
                <Text style={styles.techSpec}>
                  {ticket.technician.specialization || 'Solar PV Specialist'}
                </Text>
                <Text style={styles.techAssignedAt}>
                  Assigned {formatRelativeTime(ticket.assignedAt || ticket.technician.assignedAt)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${ticket.technician!.phoneNumber}`)}
                style={styles.callCircleBtn}
                accessibilityLabel="Call assigned technician"
              >
                <Ionicons name="call" size={16} color={colors.navy[800]} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.unassignedBox}>
              <Ionicons name="person-add-outline" size={20} color="#B54708" />
              <Text style={styles.unassignedText}>
                No technician assigned yet. Dispatch a specialist to begin repair.
              </Text>
            </View>
          )}

          <View style={styles.dispatchBtnRow}>
            <AppButton
              title={ticket.technician ? 'Reassign Technician' : 'Assign Technician'}
              variant={ticket.technician ? 'outline' : 'primary'}
              size="md"
              onPress={() => {
                setSelectedTechId(ticket.technician?.id || technicians[0]?.id || '');
                setShowAssignModal(true);
              }}
              style={{ flex: 1 }}
            />
            {ticket.technician ? (
              <AppButton
                title="View Profile"
                variant="secondary"
                size="md"
                onPress={() =>
                  router.push(`/(admin)/technicians/${ticket.technician!.id}` as any)
                }
              />
            ) : null}
          </View>
        </AppCard>

        {/* 4. Monitor & Update Progress */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="pulse-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Progress & Status Control</Text>
          </View>

          <Text style={styles.subLabel}>Update Ticket Status</Text>
          <View style={styles.statusFlowRow}>
            {TICKET_STATUS_FLOW.map((st) => {
              const active = ticket.status === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[styles.statusStepBtn, active && styles.statusStepBtnActive]}
                  onPress={() => handleStatusChange(st)}
                  disabled={isUpdating || active}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.statusStepText,
                      active && styles.statusStepTextActive,
                    ]}
                  >
                    {getTicketStatusLabel(st)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.timelineWrap}>
            <TicketProgressTimeline
              currentStatus={ticket.status}
              dates={{
                raisedAt: ticket.createdAt,
                assignedAt: ticket.assignedAt || ticket.technician?.assignedAt,
                inProgressAt: ticket.inProgressAt,
                resolvedAt: ticket.resolvedAt || ticket.resolution?.resolvedAt,
                closedAt: ticket.closedAt,
                feedbackAt: ticket.feedback?.createdAt,
              }}
              hasTechnician={Boolean(ticket.technician)}
              technicianName={ticket.technician?.name}
              hasFeedback={Boolean(ticket.feedback)}
            />
          </View>
        </AppCard>

        {/* 5. Before & After Repair Photos */}
        <BeforeAfterViewer
          images={repairImages}
          isPendingUpload={ticket.status === 'RAISED' || ticket.status === 'ASSIGNED'}
        />

        {/* 6. Completed Repair & Resolution Info */}
        {ticket.resolution ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <View
                style={[
                  styles.sectionIconCircle,
                  { backgroundColor: colors.feedback.successBg },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color={colors.feedback.success}
                />
              </View>
              <Text style={styles.sectionTitle}>Completed Repair Information</Text>
            </View>

            <View style={styles.descBox}>
              <Text style={styles.descLabel}>Technician Resolution Notes</Text>
              <Text style={styles.descText}>{ticket.resolution.technicianNotes}</Text>
            </View>

            {ticket.resolution.rootCause ? (
              <View style={styles.resolutionRow}>
                <Text style={styles.resolutionKey}>Root Cause:</Text>
                <Text style={styles.resolutionVal}>{ticket.resolution.rootCause}</Text>
              </View>
            ) : null}

            {ticket.resolution.partsReplaced && ticket.resolution.partsReplaced.length > 0 ? (
              <View style={styles.resolutionRow}>
                <Text style={styles.resolutionKey}>Parts Replaced:</Text>
                <Text style={styles.resolutionVal}>
                  {ticket.resolution.partsReplaced.join(', ')}
                </Text>
              </View>
            ) : null}

            <View style={styles.resolutionRow}>
              <Text style={styles.resolutionKey}>Resolved On:</Text>
              <Text style={styles.resolutionVal}>
                {formatDateTime(ticket.resolution.resolvedAt)}
              </Text>
            </View>
          </AppCard>
        ) : null}

        {/* 7. Customer Feedback */}
        {ticket.feedback ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <View
                style={[styles.sectionIconCircle, { backgroundColor: colors.gold[100] }]}
              >
                <Ionicons name="star" size={16} color={colors.gold[700]} />
              </View>
              <Text style={styles.sectionTitle}>Customer Feedback</Text>
            </View>
            <View style={styles.feedbackRow}>
              <RatingStars rating={ticket.feedback.rating} size={18} />
              <Text style={styles.ratingScore}>{ticket.feedback.rating}.0 / 5.0</Text>
            </View>
            {ticket.feedback.comment ? (
              <Text style={styles.feedbackComment}>
                &ldquo;{ticket.feedback.comment}&rdquo;
              </Text>
            ) : null}
          </AppCard>
        ) : null}

        {/* 8. Activity Updates */}
        {ticket.updates && ticket.updates.length > 0 ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconCircle}>
                <Ionicons name="list-outline" size={16} color={colors.navy[800]} />
              </View>
              <Text style={styles.sectionTitle}>Activity Log</Text>
            </View>
            {ticket.updates.map((upd, idx) => (
              <View
                key={upd.id}
                style={[
                  styles.updateItem,
                  idx < ticket.updates!.length - 1 && styles.updateItemBorder,
                ]}
              >
                <View style={styles.updateTop}>
                  <Text style={styles.updateTitle}>{upd.title}</Text>
                  <Text style={styles.updateTime}>{formatRelativeTime(upd.timestamp)}</Text>
                </View>
                <Text style={styles.updateMsg}>{upd.message}</Text>
              </View>
            ))}
          </AppCard>
        ) : null}
      </View>

      {/* Assign / Reassign Technician Modal */}
      <Modal
        visible={showAssignModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssignModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {ticket.technician ? 'Reassign Technician' : 'Assign Technician'}
              </Text>
              <TouchableOpacity
                onPress={() => setShowAssignModal(false)}
                accessibilityLabel="Close modal"
              >
                <Ionicons name="close" size={22} color={colors.navy[800]} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Ticket #{ticket.ticketNumber} · {ticket.customerName}
            </Text>

            <ScrollView style={styles.techPickerList}>
              {technicians.map((tech) => {
                const isSelected = selectedTechId === tech.id;
                const availMeta = getTechnicianAvailabilityMeta(tech.availability);
                return (
                  <TouchableOpacity
                    key={tech.id}
                    style={[
                      styles.techOptionCard,
                      isSelected && styles.techOptionCardSelected,
                    ]}
                    onPress={() => setSelectedTechId(tech.id)}
                    activeOpacity={0.75}
                  >
                    <AppAvatar name={tech.name} size={40} variant="navy" />
                    <View style={styles.techOptionInfo}>
                      <View style={styles.techOptionTop}>
                        <Text style={styles.techOptionName}>{tech.name}</Text>
                        <AdminTokenPill token={availMeta} size="sm" />
                      </View>
                      <Text style={styles.techOptionZone} numberOfLines={1}>
                        {tech.serviceZone}
                      </Text>
                      <Text style={styles.techOptionLoad}>
                        Active load: {tech.activeTicketsCount}/{tech.maxCapacity} tickets · Rating {tech.rating?.toFixed(1) || '4.7'}
                      </Text>
                    </View>
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={isSelected ? colors.gold[600] : colors.text.muted}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.noteLabel}>Dispatch Note (Optional)</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Add priority instructions for the technician..."
              placeholderTextColor={colors.text.muted}
              value={assignNote}
              onChangeText={setAssignNote}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowAssignModal(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title={ticket.technician ? 'Confirm Reassign' : 'Confirm Assign'}
                variant="primary"
                onPress={handleAssignSubmit}
                isLoading={isUpdating}
                disabled={!selectedTechId || isUpdating}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Customer Photo Preview Modal */}
      <Modal
        visible={Boolean(previewImageUrl)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImageUrl(null)}
      >
        <View style={styles.photoModalOverlay}>
          <TouchableOpacity
            style={styles.photoModalClose}
            onPress={() => setPreviewImageUrl(null)}
          >
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          {previewImageUrl ? (
            <Image
              source={{ uri: previewImageUrl }}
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
  headerCenter: {
    flex: 1,
  },
  headerEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  headerTicketNo: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy[800],
  },
  headerPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  body: {
    padding: spacing.md,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.feedback.successBg,
    borderWidth: 1,
    borderColor: colors.feedback.successBorder,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  feedbackBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#027A48',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.feedback.errorBg,
    borderWidth: 1,
    borderColor: colors.feedback.errorBorder,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#B42318',
  },
  reviewCard: {
    borderWidth: 1.5,
    borderColor: '#D9D6FE',
  },
  reviewHelpText: {
    fontSize: 12.5,
    color: colors.text.secondary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  reviewNoteInput: {
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: 13,
    color: colors.text.primary,
    minHeight: 56,
    marginBottom: spacing.sm,
    textAlignVertical: 'top',
  },
  reviewBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
    marginRight: spacing.xs,
  },
  dateMeta: {
    fontSize: 11.5,
    color: colors.text.muted,
  },
  descBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.sm + 2,
  },
  descLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  descText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.primary,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  metaCell: {
    flex: 1,
  },
  metaKey: {
    fontSize: 10.5,
    color: colors.text.secondary,
  },
  metaVal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
    marginTop: 1,
  },
  customerPhotosBlock: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  subLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs,
  },
  photosRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  photoThumbWrap: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs + 2,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  inlineLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  inlineLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gold[700],
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
  },
  customerLocation: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  contactActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  contactChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.small,
  },
  contactChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
  },
  assignedTechBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
    marginBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  assignedTechInfo: {
    flex: 1,
  },
  techName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techSpec: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  techAssignedAt: {
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 2,
  },
  callCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  unassignedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.feedback.warningBg,
    borderWidth: 1,
    borderColor: colors.feedback.warningBorder,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
  },
  unassignedText: {
    flex: 1,
    fontSize: 12,
    color: '#B54708',
    fontWeight: '500',
  },
  dispatchBtnRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statusFlowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  statusStepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
  },
  statusStepBtnActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  statusStepText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  statusStepTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  timelineWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.xs,
  },
  resolutionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: spacing.sm,
  },
  resolutionKey: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  resolutionVal: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
    flex: 1,
    textAlign: 'right',
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  ratingScore: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  feedbackComment: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.text.primary,
    lineHeight: 18,
  },
  updateItem: {
    paddingVertical: spacing.xs + 2,
  },
  updateItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  updateTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  updateTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
  },
  updateTime: {
    fontSize: 11,
    color: colors.text.muted,
  },
  updateMsg: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.extraLarge,
    borderTopRightRadius: borderRadius.extraLarge,
    padding: spacing.lg,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  modalSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  techPickerList: {
    maxHeight: 280,
    marginBottom: spacing.md,
  },
  techOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    marginBottom: spacing.xs + 2,
  },
  techOptionCardSelected: {
    borderColor: colors.gold[500],
    backgroundColor: colors.gold[50],
  },
  techOptionInfo: {
    flex: 1,
  },
  techOptionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  techOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navy[800],
  },
  techOptionZone: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  techOptionLoad: {
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 2,
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: 13,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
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
