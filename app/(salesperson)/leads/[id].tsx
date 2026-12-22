import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { FieldButton, FieldSubHeader } from '../../../components/field';
import { AppCard } from '../../../components/ui/AppCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { salespersonService } from '../../../services/salesperson/salespersonService';
import { CustomerLead, LeadStatus, PropertyType } from '../../../types/admin';
import {
  formatCapacity,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../../constants/fieldTheme';

type InteractionType = 'CALL' | 'VISIT' | 'EMAIL' | 'MEETING';

const INTERACTION_TYPES: { label: string; value: InteractionType }[] = [
  { label: 'Call', value: 'CALL' },
  { label: 'Site Visit', value: 'VISIT' },
  { label: 'Meeting', value: 'MEETING' },
  { label: 'Email', value: 'EMAIL' },
];

const IRREVERSIBLE_STATUSES: LeadStatus[] = ['CONVERTED', 'LOST', 'REJECTED'];

const getLocalTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDateOffsetIso = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const validateFollowUpDate = (rawDate: string): string | null => {
  const trimmed = rawDate.trim();
  if (!trimmed) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return 'Enter follow-up date in YYYY-MM-DD format.';
  }

  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return 'Enter a valid calendar date.';
  }

  if (trimmed < getLocalTodayIso()) {
    return 'Follow-up date cannot be in the past.';
  }

  return null;
};

const formatCustomerTypeLabel = (propertyType: PropertyType): string => {
  if (propertyType === 'COMMERCIAL' || propertyType === 'INDUSTRIAL') {
    return 'Commercial';
  }
  return 'Residential';
};

export default function SalespersonLeadDetailScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const router = useRouter();
  const actionLockRef = useRef(false);

  const [lead, setLead] = useState<CustomerLead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Status transition confirmation & optional remark
  const [statusNote, setStatusNote] = useState('');
  const [pendingConfirmStatus, setPendingConfirmStatus] =
    useState<LeadStatus | null>(null);

  // Follow-up form state & field validation
  const [interactionType, setInteractionType] = useState<InteractionType>('CALL');
  const [followUpDateInput, setFollowUpDateInput] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpDateError, setFollowUpDateError] = useState<string | null>(
    null
  );
  const [followUpNoteError, setFollowUpNoteError] = useState<string | null>(
    null
  );

  const syncFromLead = (data: CustomerLead) => {
    setFollowUpDateInput(data.nextFollowUpDate || '');
  };

  const loadLead = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      try {
        const data = await salespersonService.getLeadById(id);
        setLead(data);
        syncFromLead(data);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load lead details.'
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
    salespersonService
      .getLeadById(id)
      .then((data) => {
        if (active) {
          setLead(data);
          syncFromLead(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load lead details.'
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
      router.navigate('/(salesperson)' as any);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(salesperson)/leads' as any);
    }
  };

  const executeTransitionStatus = async (nextStatus: LeadStatus) => {
    if (!lead || actionLockRef.current || isUpdating) return;
    actionLockRef.current = true;
    setActionError(null);
    setBannerMsg(null);
    setIsUpdating(true);

    try {
      const updated = await salespersonService.transitionLeadStatus(
        lead.id,
        nextStatus,
        statusNote
      );
      setLead(updated);
      setStatusNote('');
      setPendingConfirmStatus(null);
      setBannerMsg(`Status updated to ${getLeadStatusMeta(nextStatus).label}.`);
    } catch (err) {
      setPendingConfirmStatus(null);
      setActionError(
        err instanceof Error ? err.message : 'Unable to update lead status.'
      );
    } finally {
      actionLockRef.current = false;
      setIsUpdating(false);
    }
  };

  const handleStatusActionPress = (nextStatus: LeadStatus) => {
    if (!lead || actionLockRef.current || isUpdating) return;
    if (IRREVERSIBLE_STATUSES.includes(nextStatus)) {
      setPendingConfirmStatus(nextStatus);
      return;
    }
    executeTransitionStatus(nextStatus);
  };

  const handleSaveFollowUp = async () => {
    if (!lead || actionLockRef.current || isUpdating) return;
    if (salespersonService.getAllowedNextStatuses(lead.status).length === 0) {
      setActionError(
        `Follow-ups cannot be added because this lead is ${getLeadStatusMeta(lead.status).label.toLowerCase()}.`
      );
      return;
    }
    setActionError(null);
    setBannerMsg(null);

    const dateErr = validateFollowUpDate(followUpDateInput);
    const noteErr = !followUpNote.trim()
      ? 'Follow-up note cannot be empty.'
      : null;

    setFollowUpDateError(dateErr);
    setFollowUpNoteError(noteErr);
    if (dateErr || noteErr) return;

    actionLockRef.current = true;
    setIsUpdating(true);
    try {
      const updated = await salespersonService.addFollowUp({
        leadId: lead.id,
        note: followUpNote.trim(),
        interactionType,
        nextFollowUpDate: followUpDateInput.trim(),
      });
      setLead(updated);
      setFollowUpNote('');
      setFollowUpDateInput(updated.nextFollowUpDate || '');
      setBannerMsg('Follow-up saved.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save follow-up.'
      );
    } finally {
      actionLockRef.current = false;
      setIsUpdating(false);
    }
  };

  const handleOpenPhone = async () => {
    if (!lead?.phoneNumber) return;
    try {
      await Linking.openURL(`tel:${lead.phoneNumber.replace(/\s+/g, '')}`);
    } catch {
      setActionError('Unable to open phone dialer on this device.');
    }
  };

  const handleOpenEmail = async () => {
    if (!lead?.email) return;
    try {
      await Linking.openURL(`mailto:${lead.email}`);
    } catch {
      setActionError('Unable to open email app on this device.');
    }
  };

  if (isLoading && !lead) {
    return <LoadingView message="Loading lead details..." color="navy" />;
  }

  if (error || !lead) {
    return (
      <ScreenWrapper disableContentPadding>
        <FieldSubHeader title="Lead Details" onBack={handleBack} />
        <View style={styles.body}>
          <ErrorView
            message={error || 'Unable to access this lead.'}
            onRetry={() => loadLead(false)}
          />
        </View>
      </ScreenWrapper>
    );
  }

  const statusMeta = getLeadStatusMeta(lead.status);
  const allowedNextStatuses = salespersonService.getAllowedNextStatuses(
    lead.status
  );
  const fullLocation =
    lead.city &&
    !lead.address.toLowerCase().includes(lead.city.toLowerCase())
      ? `${lead.address}, ${lead.city}`
      : lead.address;
  const hasNotes = Boolean(
    (lead.notes && lead.notes.trim()) ||
      (lead.additionalRemarks && lead.additionalRemarks.trim())
  );
  const confirmMeta = pendingConfirmStatus
    ? getLeadStatusMeta(pendingConfirmStatus)
    : null;
  const isNegativeConfirm =
    pendingConfirmStatus === 'LOST' || pendingConfirmStatus === 'REJECTED';

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadLead(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* A. Header */}
      <FieldSubHeader
        eyebrow={`#${lead.leadNumber}`}
        title="Lead Details"
        onBack={handleBack}
        rightContent={
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: statusMeta.bg,
                borderColor: statusMeta.border,
              },
            ]}
          >
            <Text style={[styles.statusText, { color: statusMeta.text }]}>
              {statusMeta.label}
            </Text>
          </View>
        }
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

        {/* B. Customer Information */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Customer Information</Text>

          <Text style={styles.customerName}>{lead.customerName}</Text>
          {fullLocation ? (
            <Text style={styles.addressText}>{fullLocation}</Text>
          ) : null}

          <View style={styles.metaList}>
            {lead.phoneNumber ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Phone</Text>
                <Text style={styles.metaValue}>{lead.phoneNumber}</Text>
              </View>
            ) : null}

            {lead.email ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Email</Text>
                <Text style={styles.metaValue}>{lead.email}</Text>
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Customer Type</Text>
              <Text style={styles.metaValue}>
                {formatCustomerTypeLabel(lead.propertyType)}
              </Text>
            </View>

            {lead.estimatedCapacityKw > 0 ? (
              <View style={[styles.metaRow, styles.metaRowLast]}>
                <Text style={styles.metaLabel}>System Capacity</Text>
                <Text style={styles.metaValue}>
                  {formatCapacity(lead.estimatedCapacityKw)}
                </Text>
              </View>
            ) : null}
          </View>

          {lead.phoneNumber || lead.email ? (
            <View style={styles.contactActionsRow}>
              {lead.phoneNumber ? (
                <TouchableOpacity
                  style={styles.contactActionBtn}
                  onPress={handleOpenPhone}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${lead.customerName}`}
                >
                  <Ionicons
                    name="call-outline"
                    size={15}
                    color={colors.navy[800]}
                  />
                  <Text style={styles.contactActionText}>Call</Text>
                </TouchableOpacity>
              ) : null}

              {lead.email ? (
                <TouchableOpacity
                  style={styles.contactActionBtn}
                  onPress={handleOpenEmail}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Email ${lead.customerName}`}
                >
                  <Ionicons
                    name="mail-outline"
                    size={15}
                    color={colors.navy[800]}
                  />
                  <Text style={styles.contactActionText}>Email</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </AppCard>

        {/* C. Lead Status */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.statusHeaderRow}>
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
              Lead Status
            </Text>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: statusMeta.bg,
                  borderColor: statusMeta.border,
                },
              ]}
            >
              <Text style={[styles.statusText, { color: statusMeta.text }]}>
                {statusMeta.label}
              </Text>
            </View>
          </View>

          {allowedNextStatuses.length > 0 ? (
            <View style={styles.statusActionArea}>
              <TextInput
                style={styles.textInput}
                placeholder="Optional note for status change..."
                placeholderTextColor={colors.text.muted}
                value={statusNote}
                onChangeText={setStatusNote}
                editable={!isUpdating}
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
                      onPress={() => handleStatusActionPress(nextSt)}
                      disabled={isUpdating}
                      activeOpacity={0.78}
                      accessibilityRole="button"
                      accessibilityLabel={`Mark as ${meta.label}`}
                    >
                      <Text
                        style={[
                          styles.transitionBtnText,
                          isNegative && styles.transitionBtnDangerText,
                        ]}
                      >
                        Mark as {meta.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.terminalBox}>
              <Text style={styles.terminalText}>
                This lead is {statusMeta.label.toLowerCase()} and cannot be moved
                to another stage.
              </Text>
            </View>
          )}
        </AppCard>

        {/* D. Follow-up */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Follow-up</Text>

          {(lead.nextFollowUpDate || lead.lastFollowUpAt) ? (
            <View style={styles.followUpSummaryBox}>
              {lead.nextFollowUpDate ? (
                <View style={styles.followUpSummaryItem}>
                  <Text style={styles.followUpSummaryLabel}>Next Follow-up</Text>
                  <Text style={styles.followUpSummaryValue}>
                    {formatDate(lead.nextFollowUpDate)}
                  </Text>
                </View>
              ) : null}

              {lead.lastFollowUpAt ? (
                <View style={styles.followUpSummaryItem}>
                  <Text style={styles.followUpSummaryLabel}>Last Follow-up</Text>
                  <Text style={styles.followUpSummaryValue}>
                    {formatDate(lead.lastFollowUpAt)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {allowedNextStatuses.length > 0 ? (
            <>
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
                      disabled={isUpdating}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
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

              <Text style={styles.inputLabel}>Follow-up Date (Optional)</Text>
              <TextInput
                style={[
                  styles.textInput,
                  Boolean(followUpDateError) && styles.inputErrorBorder,
                ]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.text.muted}
                value={followUpDateInput}
                onChangeText={(v) => {
                  setFollowUpDateInput(v);
                  if (followUpDateError) setFollowUpDateError(null);
                }}
                keyboardType="numbers-and-punctuation"
                editable={!isUpdating}
              />
              {followUpDateError ? (
                <Text style={styles.inlineError}>{followUpDateError}</Text>
              ) : null}

              <View style={styles.dateQuickRow}>
                {[
                  { label: 'Today', days: 0 },
                  { label: '+2 Days', days: 2 },
                  { label: '+1 Week', days: 7 },
                ].map((preset) => {
                  const iso = getDateOffsetIso(preset.days);
                  const selected = followUpDateInput.trim() === iso;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      style={[
                        styles.datePresetBtn,
                        selected && styles.datePresetBtnActive,
                      ]}
                      onPress={() => {
                        setFollowUpDateInput(iso);
                        if (followUpDateError) setFollowUpDateError(null);
                      }}
                      disabled={isUpdating}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.datePresetText,
                          selected && styles.datePresetTextActive,
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {followUpDateInput.trim() ? (
                  <TouchableOpacity
                    style={styles.datePresetBtn}
                    onPress={() => {
                      setFollowUpDateInput('');
                      if (followUpDateError) setFollowUpDateError(null);
                    }}
                    disabled={isUpdating}
                    accessibilityRole="button"
                  >
                    <Text style={styles.datePresetText}>Clear</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <Text style={styles.inputLabel}>Notes *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.multilineInput,
                  Boolean(followUpNoteError) && styles.inputErrorBorder,
                ]}
                placeholder="Record conversation details or next steps..."
                placeholderTextColor={colors.text.muted}
                value={followUpNote}
                onChangeText={(v) => {
                  setFollowUpNote(v);
                  if (followUpNoteError) setFollowUpNoteError(null);
                }}
                multiline
                textAlignVertical="top"
                editable={!isUpdating}
              />
              {followUpNoteError ? (
                <Text style={[styles.inlineError, { marginBottom: spacing.sm }]}>
                  {followUpNoteError}
                </Text>
              ) : null}

              <FieldButton
                title="Save Follow-up"
                variant="navy"
                onPress={handleSaveFollowUp}
                isLoading={isUpdating}
                disabled={isUpdating}
              />
            </>
          ) : (
            <View style={styles.terminalBox}>
              <Text style={styles.terminalText}>
                Follow-ups are closed because this lead is{' '}
                {statusMeta.label.toLowerCase()}.
              </Text>
            </View>
          )}

          <View style={styles.historyBlock}>
            <Text style={styles.historyHeading}>
              Follow-up History ({lead.activities.length})
            </Text>

            {lead.activities.length > 0 ? (
              <View style={styles.historyList}>
                {lead.activities.map((act, idx) => (
                  <View
                    key={act.id}
                    style={[
                      styles.historyRow,
                      idx < lead.activities.length - 1 && styles.historyRowBorder,
                    ]}
                  >
                    <View style={styles.actHeader}>
                      <Text style={styles.actTitle}>{act.title}</Text>
                      <Text style={styles.actTime}>
                        {formatRelativeTime(act.timestamp)}
                      </Text>
                    </View>
                    <Text style={styles.actNote}>{act.note}</Text>
                    <Text style={styles.actMeta}>
                      {act.actorName} · {formatDateTime(act.timestamp)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyHistoryText}>
                No follow-up history recorded yet.
              </Text>
            )}
          </View>
        </AppCard>

        {/* E. Lead Notes */}
        {hasNotes ? (
          <AppCard variant="elevated" style={styles.card}>
            <Text style={styles.sectionTitle}>Lead Notes</Text>
            {lead.notes ? (
              <Text style={styles.leadNotesBody}>{lead.notes}</Text>
            ) : null}
            {lead.additionalRemarks ? (
              <Text
                style={[
                  styles.leadRemarksText,
                  Boolean(lead.notes) && { marginTop: spacing.xs + 2 },
                ]}
              >
                Remarks: {lead.additionalRemarks}
              </Text>
            ) : null}
          </AppCard>
        ) : null}
      </View>

      {/* Irreversible Status Confirmation Modal */}
      <Modal
        visible={Boolean(pendingConfirmStatus)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingConfirmStatus(null)}
      >
        <View style={styles.modalBackdrop}>
          <AppCard variant="elevated" style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Confirm {confirmMeta?.label}
            </Text>
            <Text style={styles.confirmBody}>
              Mark {lead.customerName} (#{lead.leadNumber}) as{' '}
              {confirmMeta?.label}? Once updated, this lead cannot be moved to
              another stage.
            </Text>
            <View style={styles.confirmActions}>
              <FieldButton
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setPendingConfirmStatus(null)}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
              <FieldButton
                title={`Mark ${confirmMeta?.label || 'Confirm'}`}
                variant={isNegativeConfirm ? 'destructive' : 'navy'}
                size="sm"
                onPress={() => {
                  if (pendingConfirmStatus) {
                    executeTransitionStatus(pendingConfirmStatus);
                  }
                }}
                isLoading={isUpdating}
                disabled={isUpdating}
                style={{ flex: 1 }}
              />
            </View>
          </AppCard>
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
  customerName: {
    fontSize: 18,
    lineHeight: 24,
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
  contactActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  contactActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: borderRadius.medium,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  contactActionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  statusActionArea: {
    gap: spacing.sm,
  },
  transitionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  transitionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
  },
  transitionBtnPrimary: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  transitionBtnDanger: {
    backgroundColor: colors.feedback.errorBg,
    borderColor: colors.feedback.errorBorder,
  },
  transitionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
  },
  transitionBtnDangerText: {
    color: '#B42318',
  },
  terminalBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
  },
  terminalText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.secondary,
  },
  followUpSummaryBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  followUpSummaryItem: {
    minWidth: 120,
    flex: 1,
  },
  followUpSummaryLabel: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginBottom: 2,
  },
  followUpSummaryValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  interactionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  interactionChip: {
    paddingHorizontal: 12,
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
  },
  inputErrorBorder: {
    borderColor: colors.feedback.error,
  },
  inlineError: {
    fontSize: 12,
    color: colors.feedback.error,
    marginTop: 4,
  },
  multilineInput: {
    minHeight: 84,
    paddingTop: spacing.sm,
    marginBottom: spacing.sm + 2,
  },
  dateQuickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  datePresetBtn: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
  },
  datePresetBtnActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  datePresetText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  datePresetTextActive: {
    color: colors.white,
  },
  historyBlock: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  historyHeading: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.sm + 2,
  },
  historyList: {
    gap: 0,
  },
  historyRow: {
    paddingVertical: spacing.sm,
  },
  historyRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  actHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: 8,
  },
  actTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.primary,
    flex: 1,
  },
  actTime: {
    fontSize: 11,
    color: colors.text.muted,
  },
  actNote: {
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 19,
    marginBottom: 3,
  },
  actMeta: {
    fontSize: 11,
    color: colors.text.muted,
  },
  emptyHistoryText: {
    fontSize: 13,
    color: colors.text.secondary,
  },
  leadNotesBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text.primary,
  },
  leadRemarksText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.secondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    padding: spacing.lg,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs,
  },
  confirmBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
