import React, { useState } from 'react';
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
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { useTechnicianJobs } from '../../../hooks/useTechnician';
import { technicianService } from '../../../services/technician/technicianService';
import { TechnicianReportStatus } from '../../../types/technician';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const STATUS_OPTIONS: { label: string; value: TechnicianReportStatus }[] = [
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Follow-Up Required', value: 'FOLLOW_UP_REQUIRED' },
];

export default function NewTechnicianDailyReportScreen() {
  const router = useRouter();
  const { jobs } = useTechnicianJobs();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [workCompleted, setWorkCompleted] = useState('');
  const [pendingWork, setPendingWork] = useState('');
  const [problemsEncountered, setProblemsEncountered] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [totalJobsCompleted, setTotalJobsCompleted] = useState(1);
  const [hoursSpentText, setHoursSpentText] = useState('4.0');
  const [reportStatus, setReportStatus] =
    useState<TechnicianReportStatus>('COMPLETED');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReportId, setSubmittedReportId] = useState<string | null>(null);

  const toggleTicketSelection = (ticketId: string) => {
    setSelectedTicketIds((prev) =>
      prev.includes(ticketId)
        ? prev.filter((id) => id !== ticketId)
        : [...prev, ticketId]
    );
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!date.trim()) {
      setErrorMsg('Please enter the report date.');
      return;
    }
    if (!workCompleted.trim()) {
      setErrorMsg('Please enter a summary of work completed.');
      return;
    }

    const selectedJobs = jobs.filter((j) => selectedTicketIds.includes(j.id));
    const parsedHours = parseFloat(hoursSpentText);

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
        hoursSpent: Number.isFinite(parsedHours) ? parsedHours : undefined,
        status: reportStatus,
      });
      setSubmittedReportId(created.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit daily report'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Bar */}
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
          <Text style={styles.headerTitle}>Submit Daily Report</Text>
          <Text style={styles.headerSubtitle}>
            End-of-day field activity & job summary
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.feedback.error} />
            <Text style={styles.errorBannerText}>{errorMsg}</Text>
          </View>
        ) : null}

        <AppCard variant="elevated" style={styles.card}>
          {/* Date */}
          <Text style={styles.label}>Report Date *</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.text.muted}
          />

          {/* Tickets Worked On */}
          <Text style={styles.label}>Tickets Worked On</Text>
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
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={14}
                      color={selected ? colors.white : colors.navy[800]}
                    />
                    <Text
                      style={[
                        styles.ticketChipText,
                        selected && styles.ticketChipTextSelected,
                      ]}
                    >
                      #{job.ticketNumber} · {job.customerName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Text style={styles.helperText}>No assigned tickets available to link.</Text>
          )}

          {/* Work Completed */}
          <Text style={styles.label}>Work Completed *</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={workCompleted}
            onChangeText={setWorkCompleted}
            placeholder="Summarize repairs, inspections, and tests completed today..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
          />

          {/* Pending Work */}
          <Text style={styles.label}>Pending Work</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={pendingWork}
            onChangeText={setPendingWork}
            placeholder="Any follow-up tasks or parts awaited..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
          />

          {/* Problems Encountered */}
          <Text style={styles.label}>Problems Encountered</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={problemsEncountered}
            onChangeText={setProblemsEncountered}
            placeholder="Site access issues, weather delays, or hardware faults..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
          />

          {/* Additional Notes */}
          <Text style={styles.label}>Additional Notes</Text>
          <TextInput
            style={[styles.input, styles.multilineSmall]}
            value={additionalNotes}
            onChangeText={setAdditionalNotes}
            placeholder="Customer requests or safety observations..."
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
          />

          {/* Total Jobs Completed & Hours Spent */}
          <View style={styles.twoColRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Total Jobs Completed *</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() =>
                    setTotalJobsCompleted((prev) => Math.max(0, prev - 1))
                  }
                >
                  <Ionicons name="remove" size={18} color={colors.navy[800]} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{totalJobsCompleted}</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTotalJobsCompleted((prev) => prev + 1)}
                >
                  <Ionicons name="add" size={18} color={colors.navy[800]} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hours Spent</Text>
              <TextInput
                style={styles.input}
                value={hoursSpentText}
                onChangeText={setHoursSpentText}
                keyboardType="decimal-pad"
                placeholder="4.0"
                placeholderTextColor={colors.text.muted}
              />
            </View>
          </View>

          {/* Report Status */}
          <Text style={styles.label}>Shift Status</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((opt) => {
              const active = reportStatus === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.statusChip, active && styles.statusChipActive]}
                  onPress={() => setReportStatus(opt.value)}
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

          <AppButton
            title="Submit Daily Report"
            variant="primary"
            size="lg"
            onPress={handleSubmit}
            isLoading={isSubmitting}
            disabled={isSubmitting}
            fullWidth
            style={{ marginTop: spacing.md }}
          />
        </AppCard>
      </View>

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
              <Ionicons
                name="checkmark"
                size={28}
                color={colors.feedback.success}
              />
            </View>
            <Text style={styles.modalTitle}>Daily Report Submitted</Text>
            <Text style={styles.modalBody}>
              Your work report for {date} has been logged for Operations Admin review.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                title="View Report"
                variant="outline"
                onPress={() => {
                  const targetId = submittedReportId;
                  setSubmittedReportId(null);
                  router.replace(`/(technician)/reports/${targetId}` as any);
                }}
                style={{ flex: 1 }}
              />
              <AppButton
                title="All Reports"
                variant="primary"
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
  },
  body: {
    padding: spacing.md,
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
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 5,
    marginTop: spacing.sm,
  },
  helperText: {
    fontSize: 12,
    color: colors.text.muted,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 3,
    fontSize: 13.5,
    color: colors.text.primary,
    backgroundColor: colors.surface,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: spacing.sm,
  },
  multilineSmall: {
    minHeight: 68,
    paddingTop: spacing.sm,
  },
  ticketChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  ticketChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  ticketChipSelected: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  ticketChipText: {
    fontSize: 11.5,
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
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: 8,
    height: 42,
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
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    padding: spacing.xl,
    borderRadius: borderRadius.extraLarge,
    alignItems: 'center',
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.feedback.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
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
