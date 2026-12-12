import React, { useCallback, useMemo, useState } from 'react';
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
import {
  AdminFilterChips,
  AdminSearchBar,
  FilterChipOption,
} from '../../../components/admin/AdminControls';
import { SalespersonLeadCard } from '../../../components/salesperson/SalespersonLeadCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useSalespersonLeads } from '../../../hooks/useSalesperson';
import { LeadStatus } from '../../../types/admin';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type LeadFilter = LeadStatus | 'ALL' | 'IN_FOLLOW_UP' | 'CLOSED_OUT';

export default function SalespersonMyLeadsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const { leads, isLoading, isRefreshing, error, refresh } =
    useSalespersonLeads();
  const [statusOverride, setStatusOverride] = useState<LeadFilter | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  const selectedStatus: LeadFilter = useMemo(() => {
    if (statusOverride !== null) return statusOverride;
    if (
      params.status === 'NEW' ||
      params.status === 'CONTACTED' ||
      params.status === 'FOLLOW_UP' ||
      params.status === 'IN_FOLLOW_UP' ||
      params.status === 'QUALIFIED' ||
      params.status === 'SITE_SURVEY' ||
      params.status === 'QUOTED' ||
      params.status === 'CONVERTED' ||
      params.status === 'LOST' ||
      params.status === 'REJECTED' ||
      params.status === 'CLOSED_OUT'
    ) {
      return params.status;
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const counts = useMemo(() => {
    const map: Record<LeadFilter, number> = {
      ALL: leads.length,
      NEW: 0,
      CONTACTED: 0,
      FOLLOW_UP: 0,
      IN_FOLLOW_UP: 0,
      QUALIFIED: 0,
      SITE_SURVEY: 0,
      QUOTED: 0,
      CONVERTED: 0,
      LOST: 0,
      REJECTED: 0,
      CLOSED_OUT: 0,
    };
    leads.forEach((l) => {
      map[l.status] += 1;
      if (['CONTACTED', 'FOLLOW_UP', 'SITE_SURVEY', 'QUOTED'].includes(l.status)) {
        map.IN_FOLLOW_UP += 1;
      }
      if (l.status === 'LOST' || l.status === 'REJECTED') {
        map.CLOSED_OUT += 1;
      }
    });
    return map;
  }, [leads]);

  const filterOptions: FilterChipOption<LeadFilter>[] = [
    { label: 'All', value: 'ALL', count: counts.ALL },
    { label: 'New', value: 'NEW', count: counts.NEW },
    { label: 'Follow-Up', value: 'IN_FOLLOW_UP', count: counts.IN_FOLLOW_UP },
    { label: 'Qualified', value: 'QUALIFIED', count: counts.QUALIFIED },
    { label: 'Converted', value: 'CONVERTED', count: counts.CONVERTED },
    { label: 'Lost / Rejected', value: 'CLOSED_OUT', count: counts.CLOSED_OUT },
  ];

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (selectedStatus === 'IN_FOLLOW_UP') {
        if (!['CONTACTED', 'FOLLOW_UP', 'SITE_SURVEY', 'QUOTED'].includes(lead.status)) {
          return false;
        }
      } else if (selectedStatus === 'CLOSED_OUT') {
        if (lead.status !== 'LOST' && lead.status !== 'REJECTED') {
          return false;
        }
      } else if (selectedStatus !== 'ALL' && lead.status !== selectedStatus) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          lead.leadNumber.toLowerCase().includes(q) ||
          lead.customerName.toLowerCase().includes(q) ||
          lead.phoneNumber.toLowerCase().includes(q) ||
          lead.address.toLowerCase().includes(q) ||
          lead.city.toLowerCase().includes(q) ||
          (lead.inquiryType || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, selectedStatus, searchQuery]);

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

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>My Leads</Text>
          <Text style={styles.pageSubtitle}>
            Customer leads submitted under your salesperson account.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(salesperson)/add-lead' as any)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={16} color={colors.navy[900]} />
          <Text style={styles.addBtnText}>Add Lead</Text>
        </TouchableOpacity>
      </View>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search customer name, lead ID, or location..."
      />

      <AdminFilterChips
        options={filterOptions}
        selectedValue={selectedStatus}
        onSelect={(val) => setStatusOverride(val)}
      />

      {(selectedStatus !== 'ALL' || searchQuery.trim().length > 0) && (
        <View style={styles.filterSummaryRow}>
          <Text style={styles.filterSummaryText}>
            Showing {filteredLeads.length} of {leads.length} leads
          </Text>
          <TouchableOpacity
            onPress={() => {
              setStatusOverride('ALL');
              setSearchQuery('');
            }}
          >
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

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
            title={leads.length === 0 ? 'No Leads Submitted Yet' : 'No Matching Leads'}
            description={
              leads.length === 0
                ? 'Start capturing new residential or commercial solar inquiries.'
                : 'No leads match your current status filter or search query.'
            }
            actionTitle={leads.length === 0 ? 'Add New Lead' : 'Reset Filters'}
            onAction={() => {
              if (leads.length === 0) {
                router.push('/(salesperson)/add-lead' as any);
              } else {
                setStatusOverride('ALL');
                setSearchQuery('');
              }
            }}
          />
        }
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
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
    gap: spacing.sm,
    marginBottom: spacing.sm + 2,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold[500],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[900],
  },
  filterSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.xs,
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
