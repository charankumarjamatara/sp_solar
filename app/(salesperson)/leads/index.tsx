import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { FieldSearchBar } from '../../../components/field';
import { SalespersonLeadCard } from '../../../components/salesperson/SalespersonLeadCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useSalespersonLeads } from '../../../hooks/useSalesperson';
import { LeadStatus } from '../../../types/admin';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import { fieldLayout, fieldTypography } from '../../../constants/fieldTheme';

type LeadFilter = 'ALL' | 'ACTIVE' | 'CONVERTED' | 'CLOSED';

interface LeadFilterOption {
  label: string;
  value: LeadFilter;
  count: number;
}

const ACTIVE_LEAD_STATUSES: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'FOLLOW_UP',
  'QUALIFIED',
  'SITE_SURVEY',
  'QUOTED',
];

const CLOSED_LEAD_STATUSES: LeadStatus[] = ['LOST', 'REJECTED'];

export default function SalespersonMyLeadsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const { leads, isLoading, isRefreshing, error, refresh } =
    useSalespersonLeads();
  const [statusOverride, setStatusOverride] = useState<{
    value: LeadFilter;
    paramKey?: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  // Only four filters exist: All, Active, Converted, Closed.
  const selectedFilter: LeadFilter = useMemo(() => {
    if (statusOverride && statusOverride.paramKey === params.status) {
      return statusOverride.value;
    }
    if (
      params.status === 'ACTIVE' ||
      params.status === 'NEW' ||
      params.status === 'CONTACTED' ||
      params.status === 'FOLLOW_UP' ||
      params.status === 'QUALIFIED' ||
      params.status === 'SITE_SURVEY' ||
      params.status === 'QUOTED'
    ) {
      return 'ACTIVE';
    }
    if (params.status === 'CONVERTED') {
      return 'CONVERTED';
    }
    if (
      params.status === 'CLOSED' ||
      params.status === 'CLOSED_OUT' ||
      params.status === 'LOST' ||
      params.status === 'REJECTED'
    ) {
      return 'CLOSED';
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const counts = useMemo(() => {
    let active = 0;
    let converted = 0;
    let closed = 0;

    leads.forEach((lead) => {
      if (ACTIVE_LEAD_STATUSES.includes(lead.status)) {
        active += 1;
      } else if (lead.status === 'CONVERTED') {
        converted += 1;
      } else if (CLOSED_LEAD_STATUSES.includes(lead.status)) {
        closed += 1;
      }
    });

    return {
      ALL: leads.length,
      ACTIVE: active,
      CONVERTED: converted,
      CLOSED: closed,
    };
  }, [leads]);

  const filterOptions: LeadFilterOption[] = [
    { label: 'All', value: 'ALL', count: counts.ALL },
    { label: 'Active', value: 'ACTIVE', count: counts.ACTIVE },
    { label: 'Converted', value: 'CONVERTED', count: counts.CONVERTED },
    { label: 'Closed', value: 'CLOSED', count: counts.CLOSED },
  ];

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (
        selectedFilter === 'ACTIVE' &&
        !ACTIVE_LEAD_STATUSES.includes(lead.status)
      ) {
        return false;
      }
      if (selectedFilter === 'CONVERTED' && lead.status !== 'CONVERTED') {
        return false;
      }
      if (
        selectedFilter === 'CLOSED' &&
        !CLOSED_LEAD_STATUSES.includes(lead.status)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const qDigits = q.replace(/\D/g, '');
        const phoneLower = (lead.phoneNumber || '').toLowerCase();
        const phoneDigits = (lead.phoneNumber || '').replace(/\D/g, '');

        const matchesPhone =
          phoneLower.includes(q) ||
          (qDigits.length >= 3 && phoneDigits.includes(qDigits));

        return (
          lead.customerName.toLowerCase().includes(q) ||
          lead.leadNumber.toLowerCase().includes(q) ||
          lead.id.toLowerCase().includes(q) ||
          matchesPhone ||
          (lead.address || '').toLowerCase().includes(q) ||
          (lead.city || '').toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [leads, selectedFilter, searchQuery]);

  if (isLoading && leads.length === 0) {
    return <LoadingView message="Loading your leads..." color="navy" />;
  }

  if (error && leads.length === 0) {
    return (
      <ErrorView
        message={error || 'Unable to load your leads.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  const hasActiveFilter =
    selectedFilter !== 'ALL' || searchQuery.trim().length > 0;

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.introRow}>
        <Text style={styles.pageTitle}>My Leads</Text>
        <Text style={styles.pageSubtitle}>Manage your customer enquiries</Text>
      </View>

      <FieldSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search name, lead ID, phone, or location..."
      />

      <View style={styles.filterRow}>
        {filterOptions.map((option) => {
          const isSelected = option.value === selectedFilter;
          return (
            <TouchableOpacity
              key={option.value}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
              activeOpacity={0.75}
              onPress={() =>
                setStatusOverride({ value: option.value, paramKey: params.status })
              }
              accessibilityRole="button"
              accessibilityLabel={`Filter by ${option.label}`}
            >
              <Text
                style={[
                  styles.filterChipLabel,
                  isSelected && styles.filterChipLabelActive,
                ]}
                numberOfLines={1}
              >
                {option.label}
              </Text>
              <View
                style={[
                  styles.filterChipCount,
                  isSelected && styles.filterChipCountActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipCountText,
                    isSelected && styles.filterChipCountTextActive,
                  ]}
                >
                  {option.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {hasActiveFilter && (
        <View style={styles.filterSummaryRow}>
          <Text style={styles.filterSummaryText}>
            Showing {filteredLeads.length} of {leads.length} leads
          </Text>
          <TouchableOpacity
            onPress={() => {
              setStatusOverride({ value: 'ALL', paramKey: params.status });
              setSearchQuery('');
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
          >
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const selectedLabel =
    filterOptions.find((f) => f.value === selectedFilter)?.label ||
    selectedFilter;

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SalespersonLeadCard
            lead={item}
            onPress={() => router.push(`/(salesperson)/leads/${item.id}` as any)}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="briefcase-outline"
            title={
              leads.length === 0
                ? 'No Leads Yet'
                : searchQuery.trim()
                  ? 'No Matching Leads'
                  : `No ${selectedLabel} Leads`
            }
            description={
              leads.length === 0
                ? 'Use Add Lead below to register your first customer enquiry.'
                : searchQuery.trim()
                  ? `No leads match "${searchQuery.trim()}" under ${selectedLabel}.`
                  : `There are currently no leads in the ${selectedLabel} category.`
            }
            actionTitle={leads.length === 0 ? undefined : 'Show All Leads'}
            onAction={
              leads.length === 0
                ? undefined
                : () => {
                    setStatusOverride({ value: 'ALL', paramKey: params.status });
                    setSearchQuery('');
                  }
            }
          />
        }
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={isRefreshing}
        onRefresh={() => refresh(true)}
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
    paddingHorizontal: fieldLayout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: 36,
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: spacing.xs,
  },
  introRow: {
    marginTop: spacing.xxs,
    marginBottom: spacing.md,
  },
  pageTitle: {
    ...fieldTypography.pageTitle,
  },
  pageSubtitle: {
    ...fieldTypography.pageSubtitle,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.xs + 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 5,
  },
  filterChipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  filterChipLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  filterChipLabelActive: {
    color: colors.white,
    fontWeight: '700',
  },
  filterChipCount: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 9,
  },
  filterChipCountActive: {
    backgroundColor: colors.navy[700],
  },
  filterChipCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  filterChipCountTextActive: {
    color: colors.gold[300],
  },
  filterSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  filterSummaryText: {
    fontSize: 11.5,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  resetText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.gold[700],
  },
});
