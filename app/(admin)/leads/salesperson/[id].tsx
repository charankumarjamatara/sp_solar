import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../../components/common/ScreenWrapper';
import { AppCard } from '../../../../components/ui/AppCard';
import { AppAvatar } from '../../../../components/ui/AppAvatar';
import { LoadingView } from '../../../../components/ui/LoadingState';
import { ErrorView } from '../../../../components/ui/ErrorState';
import { AdminTokenPill } from '../../../../components/admin/AdminTokenPill';
import { adminService } from '../../../../services/admin/adminService';
import { CustomerLead, Salesperson } from '../../../../types/admin';
import {
  formatCapacity,
  formatCurrencyInr,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../../../utils/formatters';
import { colors } from '../../../../constants/colors';
import { borderRadius, spacing } from '../../../../constants/theme';

export default function AdminSalespersonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [salesperson, setSalesperson] = useState<Salesperson | null>(null);
  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      setError(null);
      try {
        const res = await adminService.getSalespersonById(id);
        setSalesperson(res.salesperson);
        setLeads(res.leads);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load salesperson details'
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
      .getSalespersonById(id)
      .then((res) => {
        if (active) {
          setSalesperson(res.salesperson);
          setLeads(res.leads);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load salesperson details'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading && !salesperson) {
    return <LoadingView message="Loading salesperson report..." color="navy" />;
  }

  if (error || !salesperson) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Salesperson Profile',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Salesperson not found.'}
          onRetry={() => loadData(false)}
        />
      </ScreenWrapper>
    );
  }

  const targetPct = Math.min(
    100,
    Math.round(
      (salesperson.monthlyRevenueInr / Math.max(salesperson.monthlyTargetInr, 1)) * 100
    )
  );
  const convPct = salesperson.totalLeadsCount
    ? Math.round((salesperson.convertedLeadsCount / salesperson.totalLeadsCount) * 100)
    : 0;

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadData(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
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
          <Text style={styles.headerEyebrow}>Salesperson Report</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {salesperson.name}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* Profile Card */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.profileRow}>
            <AppAvatar name={salesperson.name} size={56} variant="navy" />
            <View style={styles.profileInfo}>
              <Text style={styles.spName}>{salesperson.name}</Text>
              <Text style={styles.spTerritory}>{salesperson.territory}</Text>
            </View>
          </View>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`tel:${salesperson.phoneNumber}`)}
            >
              <Ionicons name="call-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactText}>{salesperson.phoneNumber}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`mailto:${salesperson.email}`)}
            >
              <Ionicons name="mail-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactText} numberOfLines={1}>
                {salesperson.email}
              </Text>
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* Sales Performance Card */}
        <AppCard variant="elevated" style={styles.card}>
          <Text style={styles.cardTitle}>Sales Performance</Text>
          <View style={styles.metricsRow}>
            <View style={styles.metricCell}>
              <Text style={styles.metricVal}>{salesperson.activeLeadsCount}</Text>
              <Text style={styles.metricKey}>Active Leads</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricVal, { color: colors.feedback.success }]}>
                {salesperson.convertedLeadsCount}
              </Text>
              <Text style={styles.metricKey}>Converted</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={styles.metricVal}>{convPct}%</Text>
              <Text style={styles.metricKey}>Conv. Rate</Text>
            </View>
          </View>

          <View style={styles.targetBox}>
            <View style={styles.targetHeader}>
              <Text style={styles.targetLabel}>
                Monthly Attainment: {formatCurrencyInr(salesperson.monthlyRevenueInr)} /{' '}
                {formatCurrencyInr(salesperson.monthlyTargetInr)}
              </Text>
              <Text style={styles.targetPct}>{targetPct}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${targetPct}%` }]} />
            </View>
          </View>
        </AppCard>

        {/* Submitted Leads */}
        <Text style={styles.sectionTitle}>Submitted Leads ({leads.length})</Text>

        {leads.map((lead) => {
          const statusMeta = getLeadStatusMeta(lead.status);
          return (
            <AppCard
              key={lead.id}
              variant="elevated"
              style={styles.leadCard}
              onPress={() => router.push(`/(admin)/leads/${lead.id}` as any)}
            >
              <View style={styles.leadTopRow}>
                <Text style={styles.leadNumber}>{lead.leadNumber}</Text>
                <AdminTokenPill token={statusMeta} size="sm" />
              </View>
              <Text style={styles.leadCustomer}>{lead.customerName}</Text>
              <Text style={styles.leadMeta}>
                {formatCapacity(lead.estimatedCapacityKw)} ·{' '}
                {formatCurrencyInr(lead.estimatedValueInr)} · Updated{' '}
                {formatRelativeTime(lead.updatedAt)}
              </Text>
            </AppCard>
          );
        })}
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
    marginBottom: spacing.sm + 2,
  },
  profileInfo: {
    flex: 1,
  },
  spName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  spTerritory: {
    fontSize: 12.5,
    color: colors.text.secondary,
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
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm + 2,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.navy[800],
  },
  metricKey: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 2,
  },
  targetBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.sm,
  },
  targetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  targetLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.primary,
  },
  targetPct: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border.default,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.gold[500],
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: spacing.xs + 2,
  },
  leadCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    marginBottom: spacing.sm,
  },
  leadTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  leadNumber: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  leadCustomer: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
  },
  leadMeta: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 3,
  },
});
