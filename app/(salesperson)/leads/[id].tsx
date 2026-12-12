import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { salespersonService } from '../../../services/salesperson/salespersonService';
import { CustomerLead, LeadStatus } from '../../../types/admin';
import {
  formatCapacity,
  formatCurrencyInr,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type InteractionType = 'CALL' | 'VISIT' | 'EMAIL' | 'MEETING';

const INTERACTION_TYPES: { label: string; value: InteractionType }[] = [
  { label: 'Call', value: 'CALL' },
  { label: 'Site Visit', value: 'VISIT' },
  { label: 'Meeting', value: 'MEETING' },
  { label: 'Email', value: 'EMAIL' },
];

export default function SalespersonLeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [lead, setLead] = useState<CustomerLead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Follow-up form state
  const [interactionType, setInteractionType] = useState<InteractionType>('CALL');
  const [followUpNote, setFollowUpNote] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');

  // Status transition note
  const [statusNote, setStatusNote] = useState('');

  // Reply to Admin feedback state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Edit Lead Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editAddress, setEditAddress] = useState('');
  const [editCapacityText, setEditCapacityText] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editNextFollowUp, setEditNextFollowUp] = useState('');

  const syncEditFields = (data: CustomerLead) => {
    setNextFollowUpDate(data.nextFollowUpDate || '');
    setEditAddress(data.address);
    setEditCapacityText(String(data.estimatedCapacityKw));
    setEditNotes(data.notes);
    setEditNextFollowUp(data.nextFollowUpDate || '');
  };

  const loadLead = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      try {
        const data = await salespersonService.getLeadById(id);
        setLead(data);
        syncEditFields(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load lead details');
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
    salespersonService
      .getLeadById(id)
      .then((data) => {
        if (active) {
          setLead(data);
          syncEditFields(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load lead details');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleTransitionStatus = async (nextStatus: LeadStatus) => {
    if (!lead || isUpdating) return;
    setActionError(null);
    setIsUpdating(true);
    try {
      const updated = await salespersonService.transitionLeadStatus(
        lead.id,
        nextStatus,
        statusNote
      );
      setLead(updated);
      setStatusNote('');
      setBannerMsg(
        `Lead moved to ${getLeadStatusMeta(nextStatus).label}.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update lead status'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddFollowUp = async () => {
    if (!lead || isUpdating) return;
    setActionError(null);
    if (!followUpNote.trim()) {
      setActionError('Please enter a follow-up interaction note.');
      return;
    }

    setIsUpdating(true);
    try {
      const updated = await salespersonService.addFollowUp({
        leadId: lead.id,
        note: followUpNote,
        interactionType,
        nextFollowUpDate,
      });
      setLead(updated);
      setFollowUpNote('');
      setBannerMsg('Follow-up interaction recorded.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to log follow-up'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkFeedbackRead = async (feedbackId: string) => {
    if (!lead) return;
    try {
      const updated = await salespersonService.markAdminFeedbackRead(
        lead.id,
        feedbackId
      );
      setLead(updated);
    } catch {
      // Ignore transient error
    }
  };

  const handleSendFeedbackReply = async (feedbackId: string) => {
    if (!lead || isUpdating) return;
    const replyText = replyDrafts[feedbackId] || '';
    if (!replyText.trim()) return;

    setActionError(null);
    setIsUpdating(true);
    try {
      const updated = await salespersonService.replyToAdminFeedback(
        lead.id,
        feedbackId,
        replyText
      );
      setLead(updated);
      setReplyDrafts((prev) => ({ ...prev, [feedbackId]: '' }));
      setBannerMsg('Response recorded on lead timeline.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to send response'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveEditDetails = async () => {
    if (!lead || isUpdating) return;
    setActionError(null);
    const parsedCap = parseFloat(editCapacityText);

    setIsUpdating(true);
    try {
      const updated = await salespersonService.updateLeadDetails({
        leadId: lead.id,
        address: editAddress.trim() || undefined,
        estimatedCapacityKw:
          Number.isFinite(parsedCap) && parsedCap > 0 ? parsedCap : undefined,
        notes: editNotes.trim(),
        nextFollowUpDate: editNextFollowUp.trim(),
      });
      setLead(updated);
      syncEditFields(updated);
      setShowEditModal(false);
      setBannerMsg('Lead details updated.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update lead details'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading && !lead) {
    return <LoadingView message="Loading lead details..." color="navy" />;
  }

  if (error || !lead) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Lead Details',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Unable to access this lead.'}
          onRetry={() => loadLead(false)}
        />
      </ScreenWrapper>
    );
  }

  const statusMeta = getLeadStatusMeta(lead.status);
  const allowedNextStatuses = salespersonService.getAllowedNextStatuses(lead.status);
  const feedbackList = lead.adminFeedback || [];

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadLead(true)}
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

        <View style={styles.headerTextCol}>
          <Text style={styles.headerEyebrow}>Customer Lead</Text>
          <Text style={styles.headerTitle}>{lead.leadNumber}</Text>
        </View>

        <AdminTokenPill token={statusMeta} size="md" />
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

        {/* 1. Customer & Solar Requirement Overview */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.customerName}>{lead.customerName}</Text>
              <Text style={styles.addressText}>
                {lead.address}, {lead.city}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.editIconBtn}
              onPress={() => setShowEditModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Edit lead details"
            >
              <Ionicons name="create-outline" size={16} color={colors.navy[800]} />
              <Text style={styles.editIconText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactChip}
              onPress={() => Linking.openURL(`tel:${lead.phoneNumber}`)}
            >
              <Ionicons name="call-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactChipText}>{lead.phoneNumber}</Text>
            </TouchableOpacity>
            {lead.email ? (
              <TouchableOpacity
                style={styles.contactChip}
                onPress={() => Linking.openURL(`mailto:${lead.email}`)}
              >
                <Ionicons name="mail-outline" size={14} color={colors.navy[800]} />
                <Text style={styles.contactChipText} numberOfLines={1}>
                  {lead.email}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.specGrid}>
            <View style={styles.specCell}>
              <Text style={styles.specKey}>Inquiry Type</Text>
              <Text style={styles.specVal}>
                {lead.inquiryType || lead.propertyType}
              </Text>
            </View>
            <View style={styles.specCell}>
              <Text style={styles.specKey}>Capacity / Value</Text>
              <Text style={styles.specVal}>
                {formatCapacity(lead.estimatedCapacityKw)} ·{' '}
                {formatCurrencyInr(lead.estimatedValueInr)}
              </Text>
            </View>
          </View>

          <View style={styles.specGrid}>
            <View style={styles.specCell}>
              <Text style={styles.specKey}>Source & Submitted</Text>
              <Text style={styles.specVal}>
                {lead.source.replace(/_/g, ' ')} · {formatDate(lead.createdAt)}
              </Text>
            </View>
            <View style={styles.specCell}>
              <Text style={styles.specKey}>Next Follow-Up</Text>
              <Text style={styles.specVal}>
                {lead.nextFollowUpDate ? formatDate(lead.nextFollowUpDate) : 'Not scheduled'}
              </Text>
            </View>
          </View>

          <View style={styles.notesBox}>
            <Text style={styles.notesLabel}>Solar Requirements & Notes</Text>
            <Text style={styles.notesBody}>{lead.notes}</Text>
            {lead.additionalRemarks ? (
              <Text style={styles.remarksText}>
                Remarks: {lead.additionalRemarks}
              </Text>
            ) : null}
          </View>
        </AppCard>

        {/* 2. Admin Feedback & Lead Communication (Contextual, No Separate Chat) */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.iconCircle, { backgroundColor: colors.gold[100] }]}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={16}
                color={colors.gold[800]}
              />
            </View>
            <Text style={styles.sectionTitle}>
              Admin Feedback ({feedbackList.length})
            </Text>
          </View>

          {feedbackList.length > 0 ? (
            feedbackList.map((fb) => (
              <View
                key={fb.id}
                style={[styles.feedbackCard, !fb.isRead && styles.feedbackUnread]}
              >
                <View style={styles.feedbackTopRow}>
                  <Text style={styles.feedbackAdmin}>{fb.adminName}</Text>
                  <View style={styles.feedbackBadgeRow}>
                    <Text style={styles.feedbackDate}>
                      {formatDate(fb.createdAt)}
                    </Text>
                    <View
                      style={[
                        styles.readBadge,
                        !fb.isRead ? styles.unreadBadge : styles.readDoneBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.readBadgeText,
                          !fb.isRead
                            ? styles.unreadBadgeText
                            : styles.readDoneBadgeText,
                        ]}
                      >
                        {fb.isRead ? 'Read' : 'Unread'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.feedbackMsg}>{fb.message}</Text>

                {!fb.isRead ? (
                  <TouchableOpacity
                    style={styles.markReadBtn}
                    onPress={() => handleMarkFeedbackRead(fb.id)}
                  >
                    <Ionicons
                      name="checkmark-done-outline"
                      size={14}
                      color={colors.navy[800]}
                    />
                    <Text style={styles.markReadText}>Mark as Read</Text>
                  </TouchableOpacity>
                ) : null}

                {fb.salespersonReply ? (
                  <View style={styles.replyBox}>
                    <Text style={styles.replyLabel}>
                      Your Response ({formatRelativeTime(fb.repliedAt)}):
                    </Text>
                    <Text style={styles.replyText}>{fb.salespersonReply}</Text>
                  </View>
                ) : (
                  <View style={styles.replyInputRow}>
                    <TextInput
                      style={styles.replyInput}
                      placeholder="Add structured response to feedback..."
                      placeholderTextColor={colors.text.muted}
                      value={replyDrafts[fb.id] || ''}
                      onChangeText={(txt) =>
                        setReplyDrafts((prev) => ({ ...prev, [fb.id]: txt }))
                      }
                    />
                    <AppButton
                      title="Reply"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleSendFeedbackReply(fb.id)}
                      disabled={!(replyDrafts[fb.id] || '').trim() || isUpdating}
                    />
                  </View>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyFeedbackText}>
              No Admin feedback messages on this lead yet.
            </Text>
          )}
        </AppCard>

        {/* 3. Lead Workflow Progression */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="git-branch-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Lead Workflow Stage</Text>
          </View>

          {allowedNextStatuses.length > 0 ? (
            <>
              <Text style={styles.helperText}>
                Advance this lead along the approved sales workflow:
              </Text>
              <TextInput
                style={[styles.textInput, { marginBottom: spacing.sm }]}
                placeholder="Optional stage update remark..."
                placeholderTextColor={colors.text.muted}
                value={statusNote}
                onChangeText={setStatusNote}
              />
              <View style={styles.transitionGrid}>
                {allowedNextStatuses.map((nextSt) => {
                  const meta = getLeadStatusMeta(nextSt);
                  const isNegative = nextSt === 'LOST' || nextSt === 'REJECTED';
                  return (
                    <TouchableOpacity
                      key={nextSt}
                      style={[
                        styles.transitionBtn,
                        isNegative
                          ? styles.transitionBtnDanger
                          : styles.transitionBtnPrimary,
                      ]}
                      onPress={() => handleTransitionStatus(nextSt)}
                      disabled={isUpdating}
                      activeOpacity={0.78}
                    >
                      <Text
                        style={[
                          styles.transitionBtnText,
                          isNegative && styles.transitionBtnDangerText,
                        ]}
                      >
                        Move to {meta.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <View style={styles.terminalBox}>
              <Text style={styles.terminalText}>
                This lead is in terminal stage ({statusMeta.label}). No further stage transitions are permitted.
              </Text>
            </View>
          )}
        </AppCard>

        {/* 4. Record Customer Interaction / Follow-Up */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="call-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>Log Customer Follow-Up</Text>
          </View>

          <View style={styles.interactionRow}>
            {INTERACTION_TYPES.map((t) => {
              const active = interactionType === t.value;
              return (
                <TouchableOpacity
                  key={t.value}
                  style={[
                    styles.interactionChip,
                    active && styles.interactionChipActive,
                  ]}
                  onPress={() => setInteractionType(t.value)}
                >
                  <Text
                    style={[
                      styles.interactionChipText,
                      active && styles.interactionChipTextActive,
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Next Follow-Up Date (Optional, YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.textInput, { marginBottom: spacing.xs + 2 }]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.text.muted}
            value={nextFollowUpDate}
            onChangeText={setNextFollowUpDate}
          />

          <Text style={styles.inputLabel}>Interaction Summary *</Text>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            placeholder="Record customer discussion, objections, or quotation feedback..."
            placeholderTextColor={colors.text.muted}
            value={followUpNote}
            onChangeText={setFollowUpNote}
            multiline
            textAlignVertical="top"
          />

          <AppButton
            title="Add Follow-Up Note"
            variant="primary"
            size="md"
            onPress={handleAddFollowUp}
            isLoading={isUpdating}
            disabled={isUpdating || !followUpNote.trim()}
            fullWidth
          />
        </AppCard>

        {/* 5. Follow-Up & Activity Timeline */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="time-outline" size={16} color={colors.navy[800]} />
            </View>
            <Text style={styles.sectionTitle}>
              Follow-Up Timeline ({lead.activities.length})
            </Text>
          </View>

          {lead.activities.map((act, idx) => (
            <View
              key={act.id}
              style={[
                styles.actRow,
                idx < lead.activities.length - 1 && styles.actRowBorder,
              ]}
            >
              <View style={styles.actHeader}>
                <Text style={styles.actTitle}>{act.title}</Text>
                <Text style={styles.actTime}>{formatRelativeTime(act.timestamp)}</Text>
              </View>
              <Text style={styles.actNote}>{act.note}</Text>
              <Text style={styles.actMeta}>
                {act.actorName} · {formatDateTime(act.timestamp)}
              </Text>
            </View>
          ))}
        </AppCard>
      </View>

      {/* Edit Lead Details Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Lead Details</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={22} color={colors.navy[800]} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Location / Address</Text>
              <TextInput
                style={styles.textInput}
                value={editAddress}
                onChangeText={setEditAddress}
              />

              <Text style={styles.inputLabel}>Estimated Solar Capacity (kW)</Text>
              <TextInput
                style={styles.textInput}
                value={editCapacityText}
                onChangeText={setEditCapacityText}
                keyboardType="decimal-pad"
              />

              <Text style={styles.inputLabel}>Next Follow-Up Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.textInput}
                value={editNextFollowUp}
                onChangeText={setEditNextFollowUp}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.text.muted}
              />

              <Text style={styles.inputLabel}>Requirements & Notes</Text>
              <TextInput
                style={[styles.textInput, styles.multilineInput]}
                value={editNotes}
                onChangeText={setEditNotes}
                multiline
                textAlignVertical="top"
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowEditModal(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Save Changes"
                variant="primary"
                onPress={handleSaveEditDetails}
                isLoading={isUpdating}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
            </View>
          </View>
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
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  addressText: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  editIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.small,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  editIconText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm + 2,
  },
  contactChip: {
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
  contactChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
  },
  specGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  specCell: {
    flex: 1,
  },
  specKey: {
    fontSize: 10.5,
    color: colors.text.secondary,
  },
  specVal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
    marginTop: 1,
  },
  notesBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  notesLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.text.secondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  notesBody: {
    fontSize: 13,
    color: colors.text.primary,
    lineHeight: 18.5,
  },
  remarksText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 6,
    fontStyle: 'italic',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  iconCircle: {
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
  feedbackCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.sm + 2,
    marginBottom: spacing.xs + 2,
  },
  feedbackUnread: {
    backgroundColor: colors.gold[50],
    borderColor: colors.gold[400],
  },
  feedbackTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 6,
  },
  feedbackAdmin: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  feedbackBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackDate: {
    fontSize: 10.5,
    color: colors.text.muted,
  },
  readBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: borderRadius.pill,
  },
  unreadBadge: {
    backgroundColor: colors.gold[500],
  },
  readDoneBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  readBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  unreadBadgeText: {
    color: colors.navy[900],
  },
  readDoneBadgeText: {
    color: colors.text.secondary,
  },
  feedbackMsg: {
    fontSize: 12.5,
    color: colors.text.primary,
    lineHeight: 18,
    marginBottom: spacing.xs + 2,
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs + 2,
  },
  markReadText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  replyBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.small,
    padding: spacing.xs + 2,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  replyLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.text.secondary,
    marginBottom: 2,
  },
  replyText: {
    fontSize: 12,
    color: colors.text.primary,
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  replyInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.small,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: colors.text.primary,
  },
  emptyFeedbackText: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
  helperText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs + 2,
  },
  transitionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  transitionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
  },
  transitionBtnPrimary: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  transitionBtnDanger: {
    backgroundColor: '#FEF3F2',
    borderColor: '#FECDCA',
  },
  transitionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.white,
  },
  transitionBtnDangerText: {
    color: '#B42318',
  },
  terminalBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
  },
  terminalText: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
  interactionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  interactionChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
  },
  interactionChipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  interactionChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  interactionChipTextActive: {
    color: colors.white,
    fontWeight: '700',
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
    minHeight: 80,
    paddingTop: spacing.sm,
    marginBottom: spacing.sm + 2,
  },
  actRow: {
    paddingVertical: spacing.sm,
  },
  actRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  actHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  actTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
  },
  actTime: {
    fontSize: 11,
    color: colors.text.muted,
  },
  actNote: {
    fontSize: 12.5,
    color: colors.text.primary,
    lineHeight: 18,
    marginBottom: 3,
  },
  actMeta: {
    fontSize: 10.5,
    color: colors.text.muted,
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
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  modalScroll: {
    maxHeight: 340,
    marginBottom: spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
