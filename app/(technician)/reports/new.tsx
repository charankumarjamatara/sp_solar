import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { FieldButton, FieldSubHeader } from '../../../components/field';
import { AppCard } from '../../../components/ui/AppCard';
import { useTechnicianJobs } from '../../../hooks/useTechnician';
import { imageService } from '../../../services/media/imageService';
import { technicianService } from '../../../services/technician/technicianService';
import {
  DailyReportAttachment,
  TechnicianReportStatus,
} from '../../../types/technician';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../../constants/fieldTheme';

const MAX_REPORT_PHOTOS = 6;

const STATUS_OPTIONS: { label: string; value: TechnicianReportStatus }[] = [
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Follow-Up Required', value: 'FOLLOW_UP_REQUIRED' },
];

const getLocalTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const validateReportDate = (rawDate: string): string | null => {
  const trimmed = rawDate.trim();
  if (!trimmed) {
    return 'Report date is required.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return 'Enter report date in YYYY-MM-DD format.';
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
  if (trimmed > getLocalTodayIso()) {
    return 'Report date cannot be in the future.';
  }
  return null;
};

export default function NewTechnicianDailyReportScreen() {
  const router = useRouter();
  const { jobs } = useTechnicianJobs();
  const submitLockRef = useRef(false);

  const todayStr = getLocalTodayIso();

  // Section A: Report Information
  const [date, setDate] = useState(todayStr);
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [reportStatus, setReportStatus] =
    useState<TechnicianReportStatus>('COMPLETED');

  // Section B: Work Summary
  const [workCompleted, setWorkCompleted] = useState('');
  const [totalJobsCompleted, setTotalJobsCompleted] = useState(1);
  const [hoursSpentText, setHoursSpentText] = useState('4.0');
  const [pendingWork, setPendingWork] = useState('');
  const [problemsEncountered, setProblemsEncountered] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Attachments & UI state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<DailyReportAttachment[]>([]);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReportId, setSubmittedReportId] = useState<string | null>(
    null
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(technician)/reports' as any);
    }
  };

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (errorMsg) setErrorMsg(null);
  };

  const toggleTicketSelection = (ticketId: string) => {
    setSelectedTicketIds((prev) =>
      prev.includes(ticketId)
        ? prev.filter((id) => id !== ticketId)
        : [...prev, ticketId]
    );
  };

  const handleCapturePhoto = async () => {
    if (isPickingPhoto || isSubmitting) return;
    setPhotoError(null);
    if (attachments.length >= MAX_REPORT_PHOTOS) {
      setPhotoError(
        `You can attach up to ${MAX_REPORT_PHOTOS} photos per report.`
      );
      return;
    }
    setIsPickingPhoto(true);
    try {
      const captured = await imageService.takePhotoWithCamera();
      if (!captured) return;

      const validation = imageService.validateImage(captured);
      if (!validation.isValid) {
        setPhotoError(validation.error || 'Invalid photo selected.');
        return;
      }

      const now = new Date().toISOString();
      setAttachments((prev) => [
        ...prev,
        {
          id: `rep_img_${Date.now()}`,
          uri: captured.uri,
          name: captured.name,
          mimeType: captured.type,
          sizeBytes: captured.sizeBytes,
          addedAt: now,
        },
      ]);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Unable to capture photo from camera.'
      );
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const handlePickFromGallery = async () => {
    if (isPickingPhoto || isSubmitting) return;
    setPhotoError(null);
    const remaining = MAX_REPORT_PHOTOS - attachments.length;
    if (remaining <= 0) {
      setPhotoError(
        `You can attach up to ${MAX_REPORT_PHOTOS} photos per report.`
      );
      return;
    }
    setIsPickingPhoto(true);
    try {
      const picked = await imageService.pickImagesFromGallery({
        allowsMultipleSelection: true,
        maxSelection: remaining,
      });
      if (picked.length === 0) return;

      const validItems: DailyReportAttachment[] = [];
      let rejectedError: string | null = null;
      const now = new Date().toISOString();

      picked.forEach((img, idx) => {
        const validation = imageService.validateImage(img);
        if (validation.isValid) {
          validItems.push({
            id: `rep_img_${Date.now()}_${idx}`,
            uri: img.uri,
            name: img.name,
            mimeType: img.type,
            sizeBytes: img.sizeBytes,
            addedAt: now,
          });
        } else if (!rejectedError) {
          rejectedError =
            validation.error || 'One or more selected photos are invalid.';
        }
      });

      if (validItems.length > 0) {
        setAttachments((prev) =>
          [...prev, ...validItems].slice(0, MAX_REPORT_PHOTOS)
        );
      }
      if (rejectedError) {
        setPhotoError(rejectedError);
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Unable to select images from gallery.'
      );
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    setPhotoError(null);
    setAttachments((prev) => prev.filter((item) => item.id !== attachmentId));
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    const dateErr = validateReportDate(date);
    if (dateErr) errors.date = dateErr;

    if (!workCompleted.trim()) {
      errors.workCompleted = 'Please enter a summary of work completed.';
    }

    if (hoursSpentText.trim()) {
      const hrs = parseFloat(hoursSpentText.trim());
      if (isNaN(hrs) || hrs < 0 || hrs > 24) {
        errors.hours = 'Enter valid hours between 0 and 24.';
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMsg(
        errors.date || errors.workCompleted || errors.hours || null
      );
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (submitLockRef.current || isSubmitting) return;
    setErrorMsg(null);

    if (!validate()) return;

    const selectedJobs = jobs.filter((j) => selectedTicketIds.includes(j.id));
    const parsedHours = hoursSpentText.trim()
      ? parseFloat(hoursSpentText.trim())
      : undefined;

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const created = await technicianService.submitDailyReport({
        date: date.trim(),
        ticketIds: selectedJobs.map((j) => j.id),
        ticketNumbers: selectedJobs.map((j) => j.ticketNumber),
        workCompleted: workCompleted.trim(),
        pendingWork: pendingWork.trim() || undefined,
        problemsEncountered: problemsEncountered.trim() || undefined,
        additionalNotes: additionalNotes.trim() || undefined,
        totalJobsCompleted,
        hoursSpent:
          parsedHours !== undefined && Number.isFinite(parsedHours)
            ? parsedHours
            : undefined,
        status: reportStatus,
        attachments,
      });
      setSubmittedReportId(created.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit daily report.'
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      contentContainerStyle={styles.scrollContent}
    >
      <FieldSubHeader
        title="Create Daily Report"
        subtitle="Record your daily work summary"
        onBack={handleBack}
      />

      <View style={styles.body}>
        {errorMsg ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={17} color="#B42318" />
            <Text style={styles.errorBannerText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Section A: Report Information */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Report Information</Text>

          <Text style={styles.label}>Report Date *</Text>
          <TextInput
            style={[
              styles.input,
              Boolean(fieldErrors.date) && styles.inputErrorBorder,
            ]}
            value={date}
            onChangeText={(v) => {
              setDate(v);
              clearFieldError('date');
            }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.text.muted}
            keyboardType="numbers-and-punctuation"
            editable={!isSubmitting}
          />
          {fieldErrors.date ? (
            <Text style={styles.inlineError}>{fieldErrors.date}</Text>
          ) : null}

          <Text style={styles.label}>Jobs Handled (Optional)</Text>
          {jobs.length > 0 ? (
            <View style={styles.ticketChipsWrap}>
              {jobs.map((job) => {
                const selected = selectedTicketIds.includes(job.id);
                return (
                  <TouchableOpacity
                    key={job.id}
                    style={[
                      styles.ticketChip,
                      selected && styles.ticketChipSelected,
                    ]}
                    onPress={() => toggleTicketSelection(job.id)}
                    disabled={isSubmitting}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.ticketChipText,
                        selected && styles.ticketChipTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      #{job.ticketNumber} · {job.customerName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Text style={styles.helperText}>
              No assigned jobs available to link.
            </Text>
          )}

          <Text style={styles.label}>Report Status</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((opt) => {
              const active = reportStatus === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.statusChip, active && styles.statusChipActive]}
                  onPress={() => setReportStatus(opt.value)}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      active && styles.statusChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </AppCard>

        {/* Section B: Work Summary */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.sectionTitle}>Work Summary</Text>

          <Text style={styles.label}>Work Completed *</Text>
          <TextInput
            style={[
              styles.input,
              styles.multilineInput,
              Boolean(fieldErrors.workCompleted) && styles.inputErrorBorder,
            ]}
            value={workCompleted}
            onChangeText={(v) => {
              setWorkCompleted(v);
              clearFieldError('workCompleted');
            }}
            placeholder="Summarize repairs, inspections, and checks completed today..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
            editable={!isSubmitting}
          />
          {fieldErrors.workCompleted ? (
            <Text style={styles.inlineError}>{fieldErrors.workCompleted}</Text>
          ) : null}

          <View style={styles.twoColRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Jobs Completed</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() =>
                    setTotalJobsCompleted((prev) => Math.max(0, prev - 1))
                  }
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease jobs completed"
                >
                  <Ionicons name="remove" size={17} color={colors.navy[800]} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{totalJobsCompleted}</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTotalJobsCompleted((prev) => prev + 1)}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Increase jobs completed"
                >
                  <Ionicons name="add" size={17} color={colors.navy[800]} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hours Worked (Optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  Boolean(fieldErrors.hours) && styles.inputErrorBorder,
                ]}
                value={hoursSpentText}
                onChangeText={(v) => {
                  setHoursSpentText(v);
                  clearFieldError('hours');
                }}
                keyboardType="decimal-pad"
                placeholder="4.0"
                placeholderTextColor={colors.text.muted}
                editable={!isSubmitting}
              />
              {fieldErrors.hours ? (
                <Text style={styles.inlineError}>{fieldErrors.hours}</Text>
              ) : null}
            </View>
          </View>

          <Text style={styles.label}>Pending Work (Optional)</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={pendingWork}
            onChangeText={setPendingWork}
            placeholder="Follow-up tasks or parts awaited..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
            editable={!isSubmitting}
          />

          <Text style={styles.label}>Problems or Challenges (Optional)</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={problemsEncountered}
            onChangeText={setProblemsEncountered}
            placeholder="Site access issues, weather delays, or hardware faults..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
            editable={!isSubmitting}
          />

          <Text style={styles.label}>Additional Remarks (Optional)</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={additionalNotes}
            onChangeText={setAdditionalNotes}
            placeholder="Additional notes or observations..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
            editable={!isSubmitting}
          />

          {/* Optional Work Photos */}
          <View style={styles.photosSection}>
            <View style={styles.photoHeaderRow}>
              <Text style={[styles.label, { marginTop: 0, marginBottom: 0 }]}>
                Work Photos (Optional)
              </Text>
              <Text style={styles.photoCountText}>
                {attachments.length}/{MAX_REPORT_PHOTOS} added
              </Text>
            </View>

            <View style={styles.photoActionsRow}>
              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={handleCapturePhoto}
                disabled={isPickingPhoto || isSubmitting}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Take photo with camera"
              >
                <Ionicons
                  name="camera-outline"
                  size={16}
                  color={colors.navy[800]}
                />
                <Text style={styles.photoActionText}>Camera</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={handlePickFromGallery}
                disabled={isPickingPhoto || isSubmitting}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Choose photos from gallery"
              >
                <Ionicons
                  name="images-outline"
                  size={16}
                  color={colors.navy[800]}
                />
                <Text style={styles.photoActionText}>Gallery</Text>
              </TouchableOpacity>
            </View>

            {photoError ? (
              <Text style={styles.photoErrorText} accessibilityRole="alert">
                {photoError}
              </Text>
            ) : null}

            {attachments.length > 0 ? (
              <View style={styles.photoGrid}>
                {attachments.map((att) => (
                  <View key={att.id} style={styles.photoThumbCard}>
                    <TouchableOpacity
                      style={styles.photoThumbTouch}
                      onPress={() => setPreviewUri(att.uri)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Preview attached report photo"
                    >
                      <Image
                        source={{ uri: att.uri }}
                        style={styles.photoThumbImg}
                        contentFit="cover"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.photoRemoveBtn}
                      onPress={() => handleRemoveAttachment(att.id)}
                      accessibilityRole="button"
                      accessibilityLabel="Remove attached photo"
                    >
                      <Ionicons name="close" size={13} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyPhotoSlot}>
                <Text style={styles.emptyPhotoText}>
                  No photos attached yet.
                </Text>
              </View>
            )}
          </View>
        </AppCard>

        {/* Section C: Submission */}
        <FieldButton
          title="Submit Daily Report"
          variant="navy"
          onPress={handleSubmit}
          isLoading={isSubmitting}
          disabled={isSubmitting}
        />
      </View>

      {/* Fullscreen Photo Preview */}
      <Modal
        visible={Boolean(previewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={styles.photoPreviewOverlay}>
          <TouchableOpacity
            style={styles.photoPreviewClose}
            onPress={() => setPreviewUri(null)}
            accessibilityRole="button"
            accessibilityLabel="Close photo preview"
          >
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.photoPreviewFull}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>

      {/* Submission Confirmation Modal */}
      <Modal
        visible={Boolean(submittedReportId)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setSubmittedReportId(null);
          router.replace('/(technician)/reports' as any);
        }}
      >
        <View style={styles.modalBackdrop}>
          <AppCard variant="elevated" style={styles.modalCard}>
            <View style={styles.successCircle}>
              <Ionicons name="checkmark" size={26} color="#027A48" />
            </View>
            <Text style={styles.modalTitle}>Daily Report Submitted</Text>
            <Text style={styles.modalBody}>
              Your work report for {date} has been saved to Daily Reports.
            </Text>
            <View style={styles.modalActions}>
              <FieldButton
                title="View Report"
                variant="outline"
                size="sm"
                onPress={() => {
                  const targetId = submittedReportId;
                  setSubmittedReportId(null);
                  if (targetId) {
                    router.replace({
                      pathname: '/(technician)/reports/[id]',
                      params: { id: targetId },
                    } as any);
                  } else {
                    router.replace('/(technician)/reports' as any);
                  }
                }}
                style={{ flex: 1 }}
              />
              <FieldButton
                title="All Reports"
                variant="navy"
                size="sm"
                onPress={() => {
                  setSubmittedReportId(null);
                  router.replace('/(technician)/reports' as any);
                }}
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 5,
    marginTop: spacing.sm,
  },
  helperText: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  input: {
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
    minHeight: 92,
    paddingTop: spacing.sm,
  },
  multilineSmall: {
    minHeight: 72,
    paddingTop: spacing.sm,
  },
  ticketChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  ticketChip: {
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
  },
  ticketChipSelected: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  ticketChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
  },
  ticketChipTextSelected: {
    color: colors.white,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: 8,
    height: 44,
    backgroundColor: colors.surface,
  },
  stepperBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
  },
  statusChipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  statusChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  photosSection: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  photoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  photoCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.surfaceSubtle,
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.navy[800],
  },
  photoErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B42318',
    marginBottom: spacing.xs,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  photoThumbCard: {
    position: 'relative',
    width: 84,
    height: 84,
    borderRadius: borderRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  photoThumbTouch: {
    width: '100%',
    height: '100%',
  },
  photoThumbImg: {
    width: '100%',
    height: '100%',
  },
  photoRemoveBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.feedback.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPhotoSlot: {
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border.strong,
    borderRadius: borderRadius.small + 2,
    backgroundColor: colors.background,
  },
  emptyPhotoText: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  photoPreviewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 17, 38, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  photoPreviewClose: {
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
  photoPreviewFull: {
    width: '100%',
    height: '75%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    padding: spacing.lg,
    borderRadius: fieldLayout.cardRadius,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  successCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.feedback.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm + 2,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 6,
  },
  modalBody: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
});
