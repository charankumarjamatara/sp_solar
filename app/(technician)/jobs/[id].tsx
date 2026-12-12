import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { StatusPill } from '../../../components/ui/StatusPill';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { BeforeAfterViewer } from '../../../components/tickets/BeforeAfterViewer';
import { TicketProgressTimeline } from '../../../components/tickets/TicketProgressTimeline';
import { RepairPhotoStageSection } from '../../../components/technician/RepairPhotoStageSection';
import { technicianService } from '../../../services/technician/technicianService';
import { AdminCustomer, AdminTicket } from '../../../types/admin';
import { StagedRepairPhoto } from '../../../types/technician';
import {
  formatCapacity,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

export default function TechnicianJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [ticket, setTicket] = useState<AdminTicket | null>(null);
  const [customer, setCustomer] = useState<AdminCustomer | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Field notes & completion form state
  const [quickNote, setQuickNote] = useState('');
  const [repairNotes, setRepairNotes] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [partsReplacedText, setPartsReplacedText] = useState('');
  const [beforePhotos, setBeforePhotos] = useState<StagedRepairPhoto[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<StagedRepairPhoto[]>([]);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadJob = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      try {
        const res = await technicianService.getAssignedTicketById(id);
        setTicket(res.ticket);
        setCustomer(res.customer);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load job details');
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
      .getAssignedTicketById(id)
      .then((res) => {
        if (active) {
          setTicket(res.ticket);
          setCustomer(res.customer);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load job details');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleAcknowledge = async () => {
    if (!ticket || isSubmitting) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.acknowledgeAssignment(ticket.id);
      setTicket(updated);
      setBannerMsg('Assignment acknowledged.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not acknowledge assignment'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartRepair = async () => {
    if (!ticket || isSubmitting) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.startRepair(ticket.id);
      setTicket(updated);
      setBannerMsg('Repair started. Job status is now In Progress.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not start repair');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddQuickNote = async () => {
    if (!ticket || !quickNote.trim() || isSubmitting) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.addRepairNote(ticket.id, quickNote);
      setTicket(updated);
      setQuickNote('');
      setBannerMsg('Field note added to activity log.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add note');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!ticket || isSubmitting) return;
    setActionError(null);

    if (!repairNotes.trim()) {
      setActionError('Please enter repair completion notes before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const partsList = partsReplacedText
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);

      const updated = await technicianService.submitForAdminReview({
        ticketId: ticket.id,
        repairNotes: repairNotes.trim(),
        rootCause: rootCause.trim() || undefined,
        partsReplaced: partsList.length > 0 ? partsList : undefined,
        beforePhotos,
        afterPhotos,
      });

      setTicket(updated);
      setBeforePhotos([]);
      setAfterPhotos([]);
      setRepairNotes('');
      setRootCause('');
      setPartsReplacedText('');
      setBannerMsg(
        'Work submitted! Ticket is now Awaiting Admin Review for final resolution.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not submit for admin review'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && !ticket) {
    return <LoadingView message="Loading job details..." color="navy" />;
  }

  if (error || !ticket) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Job Details',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Unable to access this ticket.'}
          onRetry={() => loadJob(false)}
        />
      </ScreenWrapper>
    );
  }

  const priorityMeta = getTicketPriorityMeta(ticket.priority);
  const categoryLabel = ticket.categoryLabel || getTicketCategoryLabel(ticket.category);
  const customerImages = ticket.images.filter((i) => i.stage === 'CUSTOMER_ISSUE');
  const savedBeforeImages = ticket.images.filter((i) => i.stage === 'BEFORE_REPAIR');
  const savedAfterImages = ticket.images.filter((i) => i.stage === 'AFTER_REPAIR');
  const allRepairImages = [...savedBeforeImages, ...savedAfterImages];

  const inst = customer?.primaryInstallation;
  const fullAddress = customer
    ? `${customer.address.street}, ${customer.address.city}, ${customer.address.state} ${customer.address.postalCode}`
    : ticket.customerCity || 'Address on file';

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadJob(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Subheader */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.navy[800]} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerEyebrow}>Assigned Job</Text>
          <Text style={styles.headerTicketNo}>#{ticket.ticketNumber}</Text>
        </View>

        <View style={styles.headerPills}>
          <AdminTokenPill token={priorityMeta} size="sm" />
          <StatusPill status={ticket.status} size="sm" />
        </View>
      </View>

      <View style={styles.body}>
        {bannerMsg ? (
          <View style={styles.successBanner}>
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={colors.feedback.success}
            />
            <Text style={styles.successBannerText}>{bannerMsg}</Text>
            <TouchableOpacity onPress={() => setBannerMsg(null)}>
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {actionError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.feedback.error} />
            <Text style={styles.errorBannerText}>{actionError}</Text>
          </View>
        ) : null}

        {/* 1. Job Execution Actions Card (Status Workflow) */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="flash-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Job Execution & Status</Text>
          </View>

          {ticket.status === 'ASSIGNED' ? (
            <View style={styles.actionStack}>
              <View style={styles.workflowNotice}>
                <Text style={styles.workflowNoticeText}>
                  {ticket.acknowledgedAt
                    ? `Assignment acknowledged on ${formatDateTime(ticket.acknowledgedAt)}. Start repair once you arrive on site.`
                    : 'New assignment dispatched to you. Acknowledge receipt or start repair when on site.'}
                </Text>
              </View>

              {!ticket.acknowledgedAt ? (
                <AppButton
                  title="Acknowledge Assignment"
                  variant="outline"
                  size="lg"
                  onPress={handleAcknowledge}
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                  fullWidth
                />
              ) : null}

              <AppButton
                title="Start Repair"
                variant="primary"
                size="lg"
                onPress={handleStartRepair}
                isLoading={isSubmitting}
                disabled={isSubmitting}
                fullWidth
              />
            </View>
          ) : null}

          {ticket.status === 'IN_PROGRESS' ? (
            <View style={styles.actionStack}>
              <View style={styles.inProgressBanner}>
                <Ionicons name="construct" size={16} color={colors.gold[800]} />
                <Text style={styles.inProgressBannerText}>
                  Repair in progress since{' '}
                  {formatRelativeTime(ticket.inProgressAt || ticket.updatedAt)}.
                </Text>
              </View>

              {/* Quick Field Note */}
              <Text style={styles.inputLabel}>Add Field Progress Note</Text>
              <View style={styles.quickNoteRow}>
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Log diagnostic finding or status update..."
                  placeholderTextColor={colors.text.muted}
                  value={quickNote}
                  onChangeText={setQuickNote}
                />
                <AppButton
                  title="Add"
                  variant="secondary"
                  size="sm"
                  onPress={handleAddQuickNote}
                  disabled={!quickNote.trim() || isSubmitting}
                />
              </View>
            </View>
          ) : null}

          {ticket.status === 'AWAITING_ADMIN_REVIEW' ? (
            <View style={styles.reviewPendingBox}>
              <Ionicons name="hourglass-outline" size={20} color="#5925DC" />
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewPendingTitle}>
                  Submitted for Admin Review
                </Text>
                <Text style={styles.reviewPendingBody}>
                  Your repair notes and verification photos have been submitted. Operations Admin will review and mark the ticket Resolved.
                </Text>
              </View>
            </View>
          ) : null}

          {(ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') ? (
            <View style={styles.completedBox}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.feedback.success}
              />
              <Text style={styles.completedBoxText}>
                Job approved and {ticket.status === 'CLOSED' ? 'closed' : 'resolved'}.
              </Text>
            </View>
          ) : null}
        </AppCard>

        {/* 2. Before & After Photos + Completion Form (Active during IN_PROGRESS) */}
        {ticket.status === 'IN_PROGRESS' ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconCircle}>
                <Ionicons name="camera-outline" size={16} color={colors.navy[800]} />
              </View>
              <Text style={styles.sectionTitle}>Before & After Repair Photos</Text>
            </View>

            <RepairPhotoStageSection
              stage="BEFORE_REPAIR"
              savedImages={savedBeforeImages}
              stagedPhotos={beforePhotos}
              onAddPhotos={(photos) => setBeforePhotos((prev) => [...prev, ...photos])}
              onRemoveStagedPhoto={(photoId) =>
                setBeforePhotos((prev) => prev.filter((p) => p.id !== photoId))
              }
              onReplaceStagedPhoto={(photoId, replacementUri) =>
                setBeforePhotos((prev) =>
                  prev.map((p) =>
                    p.id === photoId ? { ...p, uri: replacementUri } : p
                  )
                )
              }
            />

            <RepairPhotoStageSection
              stage="AFTER_REPAIR"
              savedImages={savedAfterImages}
              stagedPhotos={afterPhotos}
              onAddPhotos={(photos) => setAfterPhotos((prev) => [...prev, ...photos])}
              onRemoveStagedPhoto={(photoId) =>
                setAfterPhotos((prev) => prev.filter((p) => p.id !== photoId))
              }
              onReplaceStagedPhoto={(photoId, replacementUri) =>
                setAfterPhotos((prev) =>
                  prev.map((p) =>
                    p.id === photoId ? { ...p, uri: replacementUri } : p
                  )
                )
              }
            />

            <Text style={styles.inputLabel}>Repair Completion Notes *</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              placeholder="Describe the repair work completed and test readings..."
              placeholderTextColor={colors.text.muted}
              value={repairNotes}
              onChangeText={setRepairNotes}
              multiline
              textAlignVertical="top"
            />

            <Text style={styles.inputLabel}>Root Cause (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., Oxidized MC4 connector on string 2"
              placeholderTextColor={colors.text.muted}
              value={rootCause}
              onChangeText={setRootCause}
            />

            <Text style={styles.inputLabel}>Parts Replaced (Optional, comma-separated)</Text>
            <TextInput
              style={[styles.textInput, { marginBottom: spacing.md }]}
              placeholder="e.g., MC4 Pair, 16A DC Fuse"
              placeholderTextColor={colors.text.muted}
              value={partsReplacedText}
              onChangeText={setPartsReplacedText}
            />

            <AppButton
              title="Submit for Admin Review"
              variant="primary"
              size="lg"
              onPress={handleSubmitForReview}
              isLoading={isSubmitting}
              disabled={isSubmitting}
              fullWidth
            />
            <Text style={styles.reviewFootnote}>
              Note: Final ticket resolution requires Operations Admin review.
            </Text>
          </AppCard>
        ) : null}

        {/* 3. Reported Problem Overview */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>{categoryLabel}</Text>
            <Text style={styles.dateMeta}>{formatDate(ticket.createdAt)}</Text>
          </View>

          <View style={styles.descBox}>
            <Text style={styles.descLabel}>Reported Issue</Text>
            <Text style={styles.descText}>{ticket.description}</Text>
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>Assigned On</Text>
              <Text style={styles.metaVal}>
                {formatDateTime(ticket.assignedAt || ticket.createdAt)}
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaKey}>Last Updated</Text>
              <Text style={styles.metaVal}>{formatRelativeTime(ticket.updatedAt)}</Text>
            </View>
          </View>

          {customerImages.length > 0 ? (
            <View style={styles.customerPhotosBlock}>
              <Text style={styles.inputLabel}>
                Customer Issue Photos ({customerImages.length})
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

        {/* 4. Customer Contact & Service Address */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="location-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Customer & Service Address</Text>
          </View>

          <Text style={styles.customerName}>{ticket.customerName}</Text>
          <Text style={styles.addressText}>{fullAddress}</Text>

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

        {/* 5. Installation Details */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons name="sunny-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Installation Details</Text>
          </View>

          <Text style={styles.systemTitle}>
            {inst?.systemName || ticket.installationName || 'Solar PV Installation'}
          </Text>

          <View style={styles.specRow}>
            <Text style={styles.specKey}>Capacity</Text>
            <Text style={styles.specVal}>
              {formatCapacity(inst?.capacityKw ?? ticket.installationCapacityKw)}
            </Text>
          </View>
          {inst ? (
            <>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Panels</Text>
                <Text style={styles.specVal}>
                  {inst.panels.count}x {inst.panels.model}
                </Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Inverter</Text>
                <Text style={styles.specVal}>
                  {inst.inverter.model} ({inst.inverter.serialNumber})
                </Text>
              </View>
              <View style={[styles.specRow, styles.specRowLast]}>
                <Text style={styles.specKey}>Inverter Status</Text>
                <Text style={styles.specVal}>{inst.inverter.status}</Text>
              </View>
            </>
          ) : null}
        </AppCard>

        {/* 6. Read-only Before/After Viewer when already submitted/resolved */}
        {ticket.status !== 'IN_PROGRESS' ? (
          <BeforeAfterViewer
            images={allRepairImages}
            isPendingUpload={ticket.status === 'ASSIGNED'}
          />
        ) : null}

        {/* 7. Submitted Repair Summary */}
        {ticket.resolution ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconCircle}>
                <Ionicons
                  name="clipboard-outline"
                  size={16}
                  color={colors.navy[800]}
                />
              </View>
              <Text style={styles.sectionTitle}>Submitted Repair Notes</Text>
            </View>
            <Text style={styles.descText}>{ticket.resolution.technicianNotes}</Text>
            {ticket.resolution.rootCause ? (
              <Text style={styles.metaNote}>
                Root Cause: {ticket.resolution.rootCause}
              </Text>
            ) : null}
            {ticket.resolution.partsReplaced &&
            ticket.resolution.partsReplaced.length > 0 ? (
              <Text style={styles.metaNote}>
                Parts: {ticket.resolution.partsReplaced.join(', ')}
              </Text>
            ) : null}
          </AppCard>
        ) : null}

        {/* 8. Service Lifecycle Timeline */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconCircle}>
              <Ionicons
                name="git-commit-outline"
                size={16}
                color={colors.navy[800]}
              />
            </View>
            <Text style={styles.sectionTitle}>Job Progress Timeline</Text>
          </View>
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
        </AppCard>

        {/* 9. Activity Log */}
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

      {/* Customer Photo Modal */}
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
  successBanner: {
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
  successBannerText: {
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
  card: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.large,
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
  actionStack: {
    gap: spacing.sm,
  },
  workflowNotice: {
    backgroundColor: colors.navy[50],
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
  },
  workflowNoticeText: {
    fontSize: 12.5,
    color: colors.navy[800],
    lineHeight: 18,
  },
  inProgressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[300],
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
  },
  inProgressBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.gold[900],
  },
  quickNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 4,
    marginTop: spacing.xs,
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: 13,
    color: colors.text.primary,
    backgroundColor: colors.surface,
  },
  multilineInput: {
    minHeight: 88,
    paddingTop: spacing.sm,
  },
  reviewFootnote: {
    fontSize: 11,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: spacing.xs + 2,
  },
  reviewPendingBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: '#F4F3FF',
    borderWidth: 1,
    borderColor: '#D9D6FE',
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
  },
  reviewPendingTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#5925DC',
    marginBottom: 2,
  },
  reviewPendingBody: {
    fontSize: 12,
    color: colors.text.primary,
    lineHeight: 17,
  },
  completedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.feedback.successBg,
    borderWidth: 1,
    borderColor: colors.feedback.successBorder,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
  },
  completedBoxText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#027A48',
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontSize: 15.5,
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
    marginBottom: spacing.sm,
  },
  descLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.text.secondary,
    textTransform: 'uppercase',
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
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
    marginTop: 1,
  },
  customerPhotosBlock: {
    marginTop: spacing.sm + 2,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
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
  customerName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text.primary,
  },
  addressText: {
    fontSize: 12.5,
    color: colors.text.secondary,
    lineHeight: 18,
    marginTop: 3,
    marginBottom: spacing.sm,
  },
  contactActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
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
  systemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: spacing.sm,
  },
  specRowLast: {
    borderBottomWidth: 0,
  },
  specKey: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  specVal: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
    textAlign: 'right',
    flex: 1,
  },
  metaNote: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 6,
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
