import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { adminService } from '../../../services/admin/adminService';
import { CustomerLead, LeadStatus } from '../../../types/admin';
import {
  formatCapacity,
  formatCurrencyInr,
  formatDateTime,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

const LEAD_STATUS_ORDER: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'FOLLOW_UP',
  'QUALIFIED',
  'SITE_SURVEY',
  'QUOTED',
  'CONVERTED',
  'LOST',
  'REJECTED',
];

export default function AdminLeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [lead, setLead] = useState<CustomerLead | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<LeadStatus>('NEW');
  const [statusNote, setStatusNote] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const loadLead = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      setError(null);
      try {
        const data = await adminService.getLeadById(id);
        setLead(data);
        setSelectedStatus(data.status);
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
    adminService
      .getLeadById(id)
      .then((data) => {
        if (active) {
          setLead(data);
          setSelectedStatus(data.status);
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

  const handleUpdateStatus = async () => {
    if (!lead || isUpdating) return;
    setIsUpdating(true);
    try {
      const updated = await adminService.updateLeadStatus(
        lead.id,
        selectedStatus,
        statusNote
      );
      setLead(updated);
      setStatusNote('');
      setBannerMsg(
        `Lead status updated to ${getLeadStatusMeta(selectedStatus).label} (in-memory session)`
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
          message={error || 'Lead not found.'}
          onRetry={() => loadLead(false)}
        />
      </ScreenWrapper>
    );
  }

  const statusMeta = getLeadStatusMeta(lead.status);

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadLead(true)}
      isRefreshing={isRefreshing}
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
          <Text style={styles.headerEyebrow}>Customer Lead</Text>
          <Text style={styles.headerTitle}>{lead.leadNumber}</Text>
        </View>
        <AdminTokenPill token={statusMeta} size="md" />
      </View>

      <View style={styles.body}>
        {bannerMsg ? (
          <View style={styles.banner}>
            <Ionicons name="checkmark-circle" size={16} color={colors.feedback.success} />
            <Text style={styles.bannerText}>{bannerMsg}</Text>
            <TouchableOpacity onPress={() => setBannerMsg(null)}>
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* 1. Prospect Overview */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.prospectName}>{lead.customerName}</Text>
          <Text style={styles.prospectAddress}>
            {lead.address}, {lead.city}
          </Text>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`tel:${lead.phoneNumber}`)}
            >
              <Ionicons name="call-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactText}>{lead.phoneNumber}</Text>
            </TouchableOpacity>
            {lead.email ? (
              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => Linking.openURL(`mailto:${lead.email}`)}
              >
                <Ionicons name="mail-outline" size={14} color={colors.navy[800]} />
                <Text style={styles.contactText} numberOfLines={1}>
                  {lead.email}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.metricsGrid}>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Est. Capacity</Text>
              <Text style={styles.metricVal}>
                {formatCapacity(lead.estimatedCapacityKw)}
              </Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Est. Value</Text>
              <Text style={styles.metricVal}>
                {formatCurrencyInr(lead.estimatedValueInr)}
              </Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Property</Text>
              <Text style={styles.metricVal}>{lead.propertyType}</Text>
            </View>
          </View>

          <View style={styles.notesBox}>
            <Text style={styles.notesLabel}>Lead Notes ({lead.source.replace(/_/g, ' ')})</Text>
            <Text style={styles.notesBody}>{lead.notes}</Text>
          </View>

          <TouchableOpacity
            style={styles.salespersonLinkRow}
            onPress={() =>
              router.push(`/(admin)/leads/salesperson/${lead.salespersonId}` as any)
            }
          >
            <Text style={styles.salespersonLabel}>
              Assigned Salesperson:{' '}
              <Text style={styles.salespersonName}>{lead.salespersonName}</Text>
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.navy[800]} />
          </TouchableOpacity>
        </AppCard>

        {/* 2. Update Lead Status */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.cardTitle}>Update Lead Status</Text>
          <View style={styles.statusChipGrid}>
            {LEAD_STATUS_ORDER.map((st) => {
              const meta = getLeadStatusMeta(st);
              const isSelected = selectedStatus === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.statusOption,
                    isSelected && styles.statusOptionActive,
                  ]}
                  onPress={() => setSelectedStatus(st)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      isSelected && styles.statusOptionTextActive,
                    ]}
                  >
                    {meta.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.noteInput}
            placeholder="Add follow-up or conversion note (optional)..."
            placeholderTextColor={colors.text.muted}
            value={statusNote}
            onChangeText={setStatusNote}
          />

          <AppButton
            title="Save Lead Status"
            variant="primary"
            size="md"
            onPress={handleUpdateStatus}
            isLoading={isUpdating}
            disabled={isUpdating || (selectedStatus === lead.status && !statusNote.trim())}
            fullWidth
          />
        </AppCard>

        {/* 3. Lead Activity & Conversion History */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.cardTitle}>Lead Activity Timeline</Text>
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
                By {act.actorName} · {formatDateTime(act.timestamp)}
              </Text>
            </View>
          ))}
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
  banner: {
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
  bannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#027A48',
  },
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.md,
  },
  prospectName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
  },
  prospectAddress: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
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
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border.subtle,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm + 2,
  },
  metricCell: {
    flex: 1,
  },
  metricKey: {
    fontSize: 10.5,
    color: colors.text.secondary,
  },
  metricVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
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
  salespersonLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  salespersonLabel: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
  salespersonName: {
    fontWeight: '700',
    color: colors.navy[800],
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.sm,
  },
  statusChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm + 2,
  },
  statusOption: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
  },
  statusOptionActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  statusOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  statusOptionTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  noteInput: {
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: borderRadius.medium,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: 13,
    color: colors.text.primary,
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
});
