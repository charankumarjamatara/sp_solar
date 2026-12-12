import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  AdminFilterChips,
  AdminSearchBar,
  FilterChipOption,
} from '../../../components/admin/AdminControls';
import { AdminTokenPill } from '../../../components/admin/AdminTokenPill';
import { adminService } from '../../../services/admin/adminService';
import { CustomerLead, LeadStatus, Salesperson } from '../../../types/admin';
import {
  formatCapacity,
  formatCurrencyInr,
  formatRelativeTime,
  getLeadStatusMeta,
} from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type LeadsViewMode = 'LEADS' | 'SALESPERSONS';
type LeadStatusFilter = LeadStatus | 'ALL';

export default function AdminLeadsAndSalesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const [viewMode, setViewMode] = useState<LeadsViewMode>('LEADS');
  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [salespersons, setSalespersons] = useState<Salesperson[]>([]);
  const [statusOverride, setStatusOverride] = useState<LeadStatusFilter | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const selectedStatus: LeadStatusFilter = useMemo(() => {
    if (statusOverride !== null) return statusOverride;
    if (
      params.status === 'NEW' ||
      params.status === 'CONTACTED' ||
      params.status === 'FOLLOW_UP' ||
      params.status === 'QUALIFIED' ||
      params.status === 'SITE_SURVEY' ||
      params.status === 'QUOTED' ||
      params.status === 'CONVERTED' ||
      params.status === 'LOST' ||
      params.status === 'REJECTED'
    ) {
      return params.status;
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const [leadsData, spData] = await Promise.all([
        adminService.getLeads(),
        adminService.getSalespersons(),
      ]);
      setLeads(leadsData);
      setSalespersons(spData);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([adminService.getLeads(), adminService.getSalespersons()])
      .then(([leadsData, spData]) => {
        if (active) {
          setLeads(leadsData);
          setSalespersons(spData);
          setError(false);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      Promise.all([adminService.getLeads(), adminService.getSalespersons()])
        .then(([leadsData, spData]) => {
          setLeads(leadsData);
          setSalespersons(spData);
        })
        .catch(() => {});
    }, [])
  );

  const leadCounts = useMemo(() => {
    const map: Record<LeadStatusFilter, number> = {
      ALL: leads.length,
      NEW: 0,
      CONTACTED: 0,
      FOLLOW_UP: 0,
      QUALIFIED: 0,
      SITE_SURVEY: 0,
      QUOTED: 0,
      CONVERTED: 0,
      LOST: 0,
      REJECTED: 0,
    };
    leads.forEach((l) => {
      map[l.status] += 1;
    });
    return map;
  }, [leads]);

  const pipelineSummary = useMemo(() => {
    const activeValue = leads
      .filter((l) => !['CONVERTED', 'LOST', 'REJECTED'].includes(l.status))
      .reduce((sum, l) => sum + l.estimatedValueInr, 0);
    const convertedCount = leads.filter((l) => l.status === 'CONVERTED').length;
    const convRate = leads.length
      ? Math.round((convertedCount / leads.length) * 100)
      : 0;
    return { activeValue, convertedCount, convRate };
  }, [leads]);

  const leadFilterOptions: FilterChipOption<LeadStatusFilter>[] = [
    { label: 'All', value: 'ALL', count: leadCounts.ALL },
    { label: 'New', value: 'NEW', count: leadCounts.NEW },
    { label: 'Contacted', value: 'CONTACTED', count: leadCounts.CONTACTED },
    { label: 'Follow-Up', value: 'FOLLOW_UP', count: leadCounts.FOLLOW_UP },
    { label: 'Qualified', value: 'QUALIFIED', count: leadCounts.QUALIFIED },
    { label: 'Site Survey', value: 'SITE_SURVEY', count: leadCounts.SITE_SURVEY },
    { label: 'Quoted', value: 'QUOTED', count: leadCounts.QUOTED },
    { label: 'Converted', value: 'CONVERTED', count: leadCounts.CONVERTED },
    { label: 'Lost', value: 'LOST', count: leadCounts.LOST },
    { label: 'Rejected', value: 'REJECTED', count: leadCounts.REJECTED },
  ];

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (selectedStatus !== 'ALL' && lead.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          lead.leadNumber.toLowerCase().includes(q) ||
          lead.customerName.toLowerCase().includes(q) ||
          lead.city.toLowerCase().includes(q) ||
          lead.address.toLowerCase().includes(q) ||
          lead.salespersonName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, selectedStatus, searchQuery]);

  const filteredSalespersons = useMemo(() => {
    if (!searchQuery.trim()) return salespersons;
    const q = searchQuery.trim().toLowerCase();
    return salespersons.filter(
      (sp) =>
        sp.name.toLowerCase().includes(q) ||
        sp.territory.toLowerCase().includes(q) ||
        sp.email.toLowerCase().includes(q)
    );
  }, [salespersons, searchQuery]);

  if (isLoading && leads.length === 0) {
    return <LoadingView message="Loading sales & leads..." color="navy" />;
  }

  if (error && leads.length === 0) {
    return (
      <ErrorView
        message="Unable to load salespersons and leads."
        onRetry={() => loadData(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Sales & Leads</Text>
          <Text style={styles.pageSubtitle}>
            Track submitted customer leads, conversions & sales team.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.reportBtn}
          onPress={() => router.push('/(admin)/reports' as any)}
          activeOpacity={0.75}
        >
          <Ionicons name="bar-chart-outline" size={14} color={colors.navy[800]} />
          <Text style={styles.reportBtnText}>Reports</Text>
        </TouchableOpacity>
      </View>

      {/* Sales Summary Strip */}
      <View style={styles.summaryStrip}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>
            {formatCurrencyInr(pipelineSummary.activeValue)}
          </Text>
          <Text style={styles.summaryLabel}>Active Pipeline</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.feedback.success }]}>
            {pipelineSummary.convRate}%
          </Text>
          <Text style={styles.summaryLabel}>Conversion</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{salespersons.length}</Text>
          <Text style={styles.summaryLabel}>Sales Team</Text>
        </View>
      </View>

      {/* Segmented Toggle: Leads vs Salespersons */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            viewMode === 'LEADS' && styles.segmentBtnActive,
          ]}
          onPress={() => setViewMode('LEADS')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentText,
              viewMode === 'LEADS' && styles.segmentTextActive,
            ]}
          >
            Customer Leads ({leads.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            viewMode === 'SALESPERSONS' && styles.segmentBtnActive,
          ]}
          onPress={() => setViewMode('SALESPERSONS')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentText,
              viewMode === 'SALESPERSONS' && styles.segmentTextActive,
            ]}
          >
            Salespersons ({salespersons.length})
          </Text>
        </TouchableOpacity>
      </View>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={
          viewMode === 'LEADS'
            ? 'Search lead #ID, prospect, location, or rep...'
            : 'Search salesperson name or territory...'
        }
      />

      {viewMode === 'LEADS' ? (
        <AdminFilterChips
          options={leadFilterOptions}
          selectedValue={selectedStatus}
          onSelect={(val) => setStatusOverride(val)}
        />
      ) : null}
    </View>
  );

  if (viewMode === 'SALESPERSONS') {
    return (
      <ScreenWrapper disableContentPadding style={styles.screen}>
        <FlatList
          data={filteredSalespersons}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const targetPct = Math.min(
              100,
              Math.round((item.monthlyRevenueInr / Math.max(item.monthlyTargetInr, 1)) * 100)
            );
            const convPct = item.totalLeadsCount
              ? Math.round((item.convertedLeadsCount / item.totalLeadsCount) * 100)
              : 0;

            return (
              <AppCard
                variant="elevated"
                style={styles.card}
                onPress={() =>
                  router.push(`/(admin)/leads/salesperson/${item.id}` as any)
                }
              >
                <View style={styles.spTopRow}>
                  <AppAvatar name={item.name} size={46} variant="navy" />
                  <View style={styles.spInfo}>
                    <Text style={styles.spName}>{item.name}</Text>
                    <Text style={styles.spTerritory}>{item.territory}</Text>
                    <Text style={styles.spPhone}>{item.phoneNumber}</Text>
                  </View>
                  <View style={styles.convPill}>
                    <Text style={styles.convPillText}>{convPct}% Conv</Text>
                  </View>
                </View>

                <View style={styles.targetBox}>
                  <View style={styles.targetHeader}>
                    <Text style={styles.targetLabel}>
                      Monthly Revenue: {formatCurrencyInr(item.monthlyRevenueInr)} /{' '}
                      {formatCurrencyInr(item.monthlyTargetInr)}
                    </Text>
                    <Text style={styles.targetPct}>{targetPct}%</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${targetPct}%` }]} />
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.footerMeta}>
                    {item.activeLeadsCount} Active · {item.convertedLeadsCount} Converted
                  </Text>
                  <View style={styles.viewMore}>
                    <Text style={styles.viewMoreText}>Leads & Report</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={14}
                      color={colors.navy[800]}
                    />
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <EmptyState
              icon="briefcase-outline"
              title="No Salespersons Found"
              description="Try clearing your search query."
              actionTitle="Reset Search"
              onAction={() => setSearchQuery('')}
            />
          }
          contentContainerStyle={styles.listContent}
          refreshing={isRefreshing}
          onRefresh={() => loadData(true)}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const statusMeta = getLeadStatusMeta(item.status);
          return (
            <AppCard
              variant="elevated"
              style={styles.card}
              onPress={() => router.push(`/(admin)/leads/${item.id}` as any)}
            >
              <View style={styles.leadTopRow}>
                <View style={styles.leadIdRow}>
                  <Text style={styles.leadNumber}>{item.leadNumber}</Text>
                  <View style={styles.propTypePill}>
                    <Text style={styles.propTypeText}>{item.propertyType}</Text>
                  </View>
                </View>
                <AdminTokenPill token={statusMeta} size="sm" />
              </View>

              <Text style={styles.leadCustomer}>{item.customerName}</Text>
              <Text style={styles.leadAddress} numberOfLines={1}>
                {item.address}
              </Text>

              <View style={styles.leadMetricsRow}>
                <View style={styles.leadMetricBadge}>
                  <Ionicons name="sunny-outline" size={13} color={colors.gold[700]} />
                  <Text style={styles.leadMetricText}>
                    {formatCapacity(item.estimatedCapacityKw)}
                  </Text>
                </View>
                <View style={styles.leadMetricBadge}>
                  <Ionicons name="cash-outline" size={13} color={colors.navy[800]} />
                  <Text style={styles.leadMetricText}>
                    {formatCurrencyInr(item.estimatedValueInr)}
                  </Text>
                </View>
              </View>

              <View style={styles.footerRow}>
                <Text style={styles.footerMeta} numberOfLines={1}>
                  Rep: {item.salespersonName}
                </Text>
                <View style={styles.viewMore}>
                  <Text style={styles.viewMoreText}>
                    {formatRelativeTime(item.updatedAt)}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={colors.navy[800]}
                  />
                </View>
              </View>
            </AppCard>
          );
        }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="trending-up-outline"
            title="No Matching Leads"
            description="No customer leads match your selected status or search filter."
            actionTitle="Reset Filters"
            onAction={() => {
              setStatusOverride('ALL');
              setSearchQuery('');
            }}
          />
        }
        contentContainerStyle={styles.listContent}
        refreshing={isRefreshing}
        onRefresh={() => loadData(true)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing['4xl'],
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  titleCol: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  reportBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: 10,
    marginBottom: spacing.sm,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy[800],
  },
  summaryLabel: {
    fontSize: 10.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  summaryDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.border.subtle,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: 4,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: borderRadius.small,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.navy[800],
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  segmentTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  card: {
    marginBottom: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  leadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  leadIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  leadNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
  },
  propTypePill: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  propTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  leadCustomer: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text.primary,
  },
  leadAddress: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
    marginBottom: spacing.xs + 2,
  },
  leadMetricsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  leadMetricBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.small,
  },
  leadMetricText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  footerMeta: {
    fontSize: 11.5,
    color: colors.text.secondary,
    fontWeight: '500',
    flex: 1,
    marginRight: spacing.xs,
  },
  viewMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewMoreText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  spTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginBottom: spacing.sm,
  },
  spInfo: {
    flex: 1,
  },
  spName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  spTerritory: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 1,
  },
  spPhone: {
    fontSize: 11.5,
    color: colors.text.muted,
    marginTop: 1,
  },
  convPill: {
    backgroundColor: colors.feedback.successBg,
    borderWidth: 1,
    borderColor: colors.feedback.successBorder,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  convPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#027A48',
  },
  targetBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    padding: spacing.xs + 2,
    marginBottom: spacing.sm,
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
});
