import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { FieldButton, FieldSubHeader } from '../../../components/field';
import { AppCard } from '../../../components/ui/AppCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { BeforeAfterViewer } from '../../../components/tickets/BeforeAfterViewer';
import { RepairPhotoStageSection } from '../../../components/technician/RepairPhotoStageSection';
import { TechnicianJobTimeline } from '../../../components/technician/TechnicianJobTimeline';
import { technicianService } from '../../../services/technician/technicianService';
import { AdminCustomer, AdminTicket } from '../../../types/admin';
import { StagedRepairPhoto } from '../../../types/technician';
import {
  formatCapacity,
  formatDateTime,
  formatRelativeTime,
  getTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../../constants/fieldTheme';

export default function TechnicianJobDetailScreen() {
  const { id, from, fromReportId } = useLocalSearchParams<{
    id?: string;
    from?: string;
    fromReportId?: string;
  }>();
  const router = useRouter();
  const actionLockRef = useRef(false);

  const [ticket, setTicket] = useState<AdminTicket | null>(null);
  const [customer, setCustomer] = useState<AdminCustomer | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Field updates & work report state
  const [quickNote, setQuickNote] = useState('');
  const [quickNoteError, setQuickNoteError] = useState<string | null>(null);
  const [repairNotes, setRepairNotes] = useState('');
  const [repairNotesError, setRepairNotesError] = useState<string | null>(null);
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
        setError(
          err instanceof Error ? err.message : 'Unable to load job details.'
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
          setError(
            err instanceof Error ? err.message : 'Unable to load job details.'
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
    if (from === 'report' && fromReportId) {
      router.navigate({
        pathname: '/(technician)/reports/[id]',
        params: { id: fromReportId },
      } as any);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(technician)/jobs' as any);
    }
  };

  const handleAcknowledge = async () => {
    if (!ticket || actionLockRef.current || isSubmitting) return;
    actionLockRef.current = true;
    setActionError(null);
    setBannerMsg(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.acknowledgeAssignment(ticket.id);
      setTicket(updated);
      setBannerMsg('Assignment acknowledged.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not acknowledge assignment.'
      );
    } finally {
      actionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleStartJob = async () => {
    if (!ticket || actionLockRef.current || isSubmitting) return;
    actionLockRef.current = true;
    setActionError(null);
    setBannerMsg(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.startRepair(ticket.id);
      setTicket(updated);
      setBannerMsg('Job started. Status is now In Progress.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not start job.'
      );
    } finally {
      actionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleAddQuickNote = async () => {
    if (!ticket || actionLockRef.current || isSubmitting) return;
    setActionError(null);
    setBannerMsg(null);

    if (!quickNote.trim()) {
      setQuickNoteError('Enter a work note before adding.');
      return;
    }

    actionLockRef.current = true;
    setQuickNoteError(null);
    setIsSubmitting(true);
    try {
      const updated = await technicianService.addRepairNote(ticket.id, quickNote);
      setTicket(updated);
      setQuickNote('');
      setBannerMsg('Work update added.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not add note.'
      );
    } finally {
      actionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!ticket || actionLockRef.current || isSubmitting) return;
    setActionError(null);
    setBannerMsg(null);

    if (!repairNotes.trim()) {
      setRepairNotesError(
        'Please enter repair completion notes before submitting.'
      );
      setActionError('Please enter repair completion notes before submitting.');
      return;
    }

    actionLockRef.current = true;
    setRepairNotesError(null);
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
        'Work report submitted. Job is now Awaiting Admin Review.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not submit for Admin Review.'
      );
    } finally {
      actionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCallCustomer = async () => {
    if (!ticket?.customerPhone) return;
    try {
      await Linking.openURL(`tel:${ticket.customerPhone.replace(/\s+/g, '')}`);
    } catch {
      setActionError('Unable to open phone dialer on this device.');
    }
  };

  if (isLoading && !ticket) {
    return <LoadingView message="Loading job details..." color="navy" />;
  }

  if (error || !ticket) {
    return (
      <ScreenWrapper disableContentPadding>
        <FieldSubHeader title="Job Details" onBack={handleBack} />
        <View style={styles.body}>
          <ErrorView
            message={error || 'Unable to access this job.'}
            onRetry={() => loadJob(false)}
          />
        </View>
      </ScreenWrapper>
    );
  }

  const priorityMeta = getTicketPriorityMeta(ticket.priority);
  const categoryLabel =
    ticket.categoryLabel || getTicketCategoryLabel(ticket.category);
  const customerImages = ticket.images.filter(
    (i) => i.stage === 'CUSTOMER_ISSUE'
  );
  const savedBeforeImages = ticket.images.filter(
    (i) => i.stage === 'BEFORE_REPAIR'
  );
  const savedAfterImages = ticket.images.filter(
    (i) => i.stage === 'AFTER_REPAIR'
  );
  const allRepairImages = [...savedBeforeImages, ...savedAfterImages];

  const inst = customer?.primaryInstallation;
  const fullAddress = customer
    ? `${customer.address.street}, ${customer.address.city}, ${customer.address.state} ${customer.address.postalCode}`
    : ticket.customerCity || 'Address on file';
  const hasValidPhone = Boolean(
    ticket.customerPhone && ticket.customerPhone.replace(/\D/g, '').length >= 7
  );

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadJob(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Page Header */}
      <FieldSubHeader
        eyebrow={`#${ticket.ticketNumber}`}
        title={categoryLabel}
        onBack={handleBack}
        rightContent={<StatusPill status={ticket.status} size="sm" showDot={false} />}
      />

      <View style={styles.body}>
        {bannerMsg ? (
          <View style={styles.successBanner} accessibilityRole="alert">
            <Ionicons
              name="checkmark-circle-outline"
              size={17}
              color="#027A48"
            />
            <Text style={styles.successBannerText}>{bannerMsg}</Text>
            <TouchableOpacity
              onPress={() => setBannerMsg(null)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Dismiss message"
            >
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {actionError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={17} color="#B42318" />
            <Text style={styles.errorBannerText}>{actionError}</Text>
          </View>
        ) : null}

        {/* 2. Current Job Status */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.statusHeaderRow}>
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
              Job Status
            </Text>
            <StatusPill status={ticket.status} size="sm" showDot={false} />
          </View>

          {ticket.status === 'ASSIGNED' ? (
            <View style={styles.actionStack}>
              <Text style={styles.statusNoteText}>
                {ticket.acknowledgedAt
                  ? `Assignment acknowledged on ${formatDateTime(ticket.acknowledgedAt)}. Start the job once on site.`
                  : 'This job is assigned to you. Acknowledge receipt or start the job when you arrive on site.'}
              </Text>

              <View style={styles.actionBtnPair}>
                {!ticket.acknowledgedAt ? (
                  <FieldButton
                    title="Acknowledge"
                    variant="outline"
                    onPress={handleAcknowledge}
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    style={{ flex: 1 }}
                  />
                ) : null}

                <FieldButton
                  title="Start Job"
                  variant="navy"
                  onPress={handleStartJob}
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : null}

          {ticket.status === 'IN_PROGRESS' ? (
            <View style={styles.actionStack}>
              <Text style={styles.statusNoteText}>
                In progress since{' '}
                {formatRelativeTime(ticket.inProgressAt || ticket.updatedAt)}.
              </Text>

              <Text style={styles.inputLabel}>Work Update / Field Note</Text>
              <View style={styles.quickNoteRow}>
                <TextInput
                  style={[
                    styles.textInput,
                    { flex: 1, marginBottom: 0 },
                    Boolean(quickNoteError) && styles.inputErrorBorder,
                  ]}
                  placeholder="Log inspection finding or progress..."
                  placeholderTextColor={colors.text.muted}
                  value={quickNote}
                  onChangeText={(v) => {
                    setQuickNote(v);
                    if (quickNoteError) setQuickNoteError(null);
                  }}
                  editable={!isSubmitting}
                />
                <FieldButton
                  title="Add"
                  variant="navy"
                  size="sm"
                  onPress={handleAddQuickNote}
                  disabled={isSubmitting}
                  style={{ height: 44 }}
                />
              </View>
              {quickNoteError ? (
                <Text style={styles.inlineError}>{quickNoteError}</Text>
              ) : null}
            </View>
          ) : null}

          {ticket.status === 'AWAITING_ADMIN_REVIEW' ? (
            <View style={styles.reviewPendingBox}>
              <Text style={styles.reviewPendingTitle}>
                Submitted for Admin Review
              </Text>
              <Text style={styles.reviewPendingBody}>
                Your repair report and photos have been submitted. Operations
                Admin will review and finalize this ticket.
              </Text>
            </View>
          ) : null}

          {ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? (
            <View style={styles.completedBox}>
              <Text style={styles.completedBoxText}>
                Job approved by Admin and{' '}
                {ticket.status === 'CLOSED' ? 'closed' : 'resolved'}.
              </Text>
            </View>
          ) : null}
        </AppCard>

        {/* 3. Customer Information */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Customer Information</Text>

          <Text style={styles.customerName}>{ticket.customerName}</Text>
          <Text style={styles.addressText}>{fullAddress}</Text>

          <View style={styles.metaList}>
            {ticket.customerPhone ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Phone</Text>
                <Text style={styles.metaValue}>{ticket.customerPhone}</Text>
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>System</Text>
              <Text style={styles.metaValue}>
                {inst?.systemName ||
                  ticket.installationName ||
                  'Solar PV Installation'}
              </Text>
            </View>

            <View
              style={[styles.metaRow, !inst && styles.metaRowLast]}
            >
              <Text style={styles.metaLabel}>Capacity</Text>
              <Text style={styles.metaValue}>
                {formatCapacity(inst?.capacityKw ?? ticket.installationCapacityKw)}
              </Text>
            </View>

            {inst ? (
              <View style={[styles.metaRow, styles.metaRowLast]}>
                <Text style={styles.metaLabel}>Inverter</Text>
                <Text style={styles.metaValue}>{inst.inverter.model}</Text>
              </View>
            ) : null}
          </View>

          {hasValidPhone ? (
            <TouchableOpacity
              style={styles.callBtn}
              onPress={handleCallCustomer}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Call ${ticket.customerName}`}
            >
              <Ionicons
                name="call-outline"
                size={15}
                color={colors.navy[800]}
              />
              <Text style={styles.callBtnText}>Call Customer</Text>
            </TouchableOpacity>
          ) : null}
        </AppCard>

        {/* 4. Reported Issue & Customer Description */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Reported Issue</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issue Category</Text>
              <Text style={styles.metaValue}>{categoryLabel}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Priority</Text>
              <Text style={[styles.metaValue, { color: priorityMeta.text }]}>
                {priorityMeta.label}
              </Text>
            </View>
            <View style={[styles.metaRow, styles.metaRowLast]}>
              <Text style={styles.metaLabel}>Assigned On</Text>
              <Text style={styles.metaValue}>
                {formatDateTime(ticket.assignedAt || ticket.createdAt)}
              </Text>
            </View>
          </View>

          <View style={styles.descBox}>
            <Text style={styles.descLabel}>Customer Description</Text>
            <Text style={styles.descText}>{ticket.description}</Text>
          </View>

          {customerImages.length > 0 ? (
            <View style={styles.customerPhotosBlock}>
              <Text style={styles.inputLabel}>
                Customer Photos ({customerImages.length})
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.photosRow}>
                  {customerImages.map((img) => (
                    <TouchableOpacity
                      key={img.id}
                      onPress={() => setPreviewImageUrl(img.url)}
                      style={styles.photoThumbWrap}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Preview customer issue photo"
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

        {/* 5. Job Progress */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Job Progress</Text>
          <TechnicianJobTimeline
            currentStatus={ticket.status}
            dates={{
              raisedAt: ticket.createdAt,
              inProgressAt: ticket.inProgressAt,
              resolvedAt: ticket.resolvedAt || ticket.resolution?.resolvedAt,
            }}
          />
        </AppCard>

        {/* 6–8. Technician Work Report, Before/After Photos & Submit Action (when IN_PROGRESS) */}
        {ticket.status === 'IN_PROGRESS' ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Technician Work Report</Text>
            <Text style={styles.sectionSubtitle}>
              Record repairs performed and attach before/after photos before
              submitting for Admin Review.
            </Text>

            <Text style={styles.inputLabel}>Repair Notes *</Text>
            <TextInput
              style={[
                styles.textInput,
                styles.multilineInput,
                Boolean(repairNotesError) && styles.inputErrorBorder,
              ]}
              placeholder="Describe the repair work completed and test readings..."
              placeholderTextColor={colors.text.muted}
              value={repairNotes}
              onChangeText={(v) => {
                setRepairNotes(v);
                if (repairNotesError) setRepairNotesError(null);
                if (actionError) setActionError(null);
              }}
              multiline
              textAlignVertical="top"
              editable={!isSubmitting}
            />
            {repairNotesError ? (
              <Text style={[styles.inlineError, { marginBottom: spacing.sm }]}>
                {repairNotesError}
              </Text>
            ) : null}

            <Text style={styles.inputLabel}>Root Cause (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., Oxidized MC4 connector on string 2"
              placeholderTextColor={colors.text.muted}
              value={rootCause}
              onChangeText={setRootCause}
              editable={!isSubmitting}
            />

            <Text style={styles.inputLabel}>Parts Replaced (Optional)</Text>
            <TextInput
              style={[styles.textInput, { marginBottom: spacing.md }]}
              placeholder="e.g., MC4 Pair, 16A DC Fuse"
              placeholderTextColor={colors.text.muted}
              value={partsReplacedText}
              onChangeText={setPartsReplacedText}
              editable={!isSubmitting}
            />

            <RepairPhotoStageSection
              stage="BEFORE_REPAIR"
              savedImages={savedBeforeImages}
              stagedPhotos={beforePhotos}
              onAddPhotos={(photos) =>
                setBeforePhotos((prev) => [...prev, ...photos])
              }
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
              disabled={isSubmitting}
            />

            <RepairPhotoStageSection
              stage="AFTER_REPAIR"
              savedImages={savedAfterImages}
              stagedPhotos={afterPhotos}
              onAddPhotos={(photos) =>
                setAfterPhotos((prev) => [...prev, ...photos])
              }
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
              disabled={isSubmitting}
            />

            <View style={{ marginTop: spacing.xs }}>
              <FieldButton
                title="Submit for Admin Review"
                variant="navy"
                onPress={handleSubmitForReview}
                isLoading={isSubmitting}
                disabled={isSubmitting}
              />
            </View>
            <Text style={styles.reviewFootnote}>
              Final ticket approval and closure require Operations Admin review.
            </Text>
          </AppCard>
        ) : null}

        {/* Read-only Submitted Work Report & Photos when not IN_PROGRESS */}
        {ticket.status !== 'IN_PROGRESS' && ticket.resolution ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Submitted Work Report</Text>
            <View style={[styles.descBox, { marginTop: 0 }]}>
              <Text style={styles.descLabel}>Repair Notes</Text>
              <Text style={styles.descText}>
                {ticket.resolution.technicianNotes}
              </Text>
            </View>
            {ticket.resolution.rootCause ? (
              <Text style={styles.metaNote}>
                Root Cause: {ticket.resolution.rootCause}
              </Text>
            ) : null}
            {ticket.resolution.partsReplaced &&
            ticket.resolution.partsReplaced.length > 0 ? (
              <Text style={styles.metaNote}>
                Parts Replaced: {ticket.resolution.partsReplaced.join(', ')}
              </Text>
            ) : null}
          </AppCard>
        ) : null}

        {ticket.status !== 'IN_PROGRESS' ? (
          <BeforeAfterViewer
            images={allRepairImages}
            isPendingUpload={ticket.status === 'ASSIGNED'}
          />
        ) : null}
      </View>

      {/* Customer Photo Fullscreen Modal */}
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
            accessibilityRole="button"
            accessibilityLabel="Close photo preview"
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
    backgroundColor: colors.background,
  },
  body: {
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.md,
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
    fontSize: 12.5,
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
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B42318',
  },
  card: {
    marginBottom: spacing.md,
    padding: fieldLayout.cardPadding,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
  },
  sectionTitle: {
    ...fieldTypography.sectionTitle,
    color: colors.navy[800],
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.secondary,
    marginTop: -4,
    marginBottom: spacing.sm,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  statusNoteText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.secondary,
  },
  actionStack: {
    gap: spacing.sm,
  },
  actionBtnPair: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  quickNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 5,
    marginTop: spacing.xs,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    minHeight: 44,
    fontSize: 14,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    marginBottom: spacing.xs,
  },
  inputErrorBorder: {
    borderColor: colors.feedback.error,
  },
  inlineError: {
    fontSize: 12,
    color: colors.feedback.error,
    marginTop: 2,
  },
  multilineInput: {
    minHeight: 88,
    paddingTop: spacing.sm,
  },
  reviewFootnote: {
    fontSize: 11.5,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: spacing.xs + 2,
    lineHeight: 16,
  },
  reviewPendingBox: {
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
    fontSize: 12.5,
    color: colors.text.primary,
    lineHeight: 18,
  },
  completedBox: {
    backgroundColor: colors.feedback.successBg,
    borderWidth: 1,
    borderColor: colors.feedback.successBorder,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
  },
  completedBoxText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#027A48',
  },
  customerName: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    color: colors.text.primary,
  },
  addressText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.secondary,
    marginTop: 3,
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
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    marginTop: spacing.sm + 2,
    borderRadius: borderRadius.medium,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  callBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  descBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginTop: spacing.sm,
  },
  descLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  descText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text.primary,
  },
  customerPhotosBlock: {
    marginTop: spacing.sm + 2,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  photosRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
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
  metaNote: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.secondary,
    marginTop: spacing.xs + 2,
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
