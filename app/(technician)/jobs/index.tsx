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
import {
  AdminFilterChips,
  AdminSearchBar,
  FilterChipOption,
} from '../../../components/admin/AdminControls';
import { TechnicianJobCard } from '../../../components/technician/TechnicianJobCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTechnicianJobs } from '../../../hooks/useTechnician';
import { TicketPriority } from '../../../types/admin';
import { TicketStatus } from '../../../types/ticket';
import { colors } from '../../../constants/colors';
import { spacing } from '../../../constants/theme';

type JobStatusFilter = TicketStatus | 'ALL' | 'COMPLETED';
type PriorityFilter = TicketPriority | 'ALL';

export default function TechnicianJobsListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const { jobs, isLoading, isRefreshing, error, refresh } = useTechnicianJobs();
  const [statusOverride, setStatusOverride] = useState<JobStatusFilter | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  const selectedStatus: JobStatusFilter = useMemo(() => {
    if (statusOverride !== null) return statusOverride;
    if (
      params.status === 'ASSIGNED' ||
      params.status === 'IN_PROGRESS' ||
      params.status === 'AWAITING_ADMIN_REVIEW' ||
      params.status === 'COMPLETED' ||
      params.status === 'RESOLVED' ||
      params.status === 'CLOSED'
    ) {
      return params.status;
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: jobs.length,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      AWAITING_ADMIN_REVIEW: 0,
      COMPLETED: 0,
    };
    jobs.forEach((j) => {
      if (j.status === 'RESOLVED' || j.status === 'CLOSED') {
        map.COMPLETED += 1;
      } else if (map[j.status] !== undefined) {
        map[j.status] += 1;
      }
    });
    return map;
  }, [jobs]);

  const statusOptions: FilterChipOption<JobStatusFilter>[] = [
    { label: 'All', value: 'ALL', count: counts.ALL },
    { label: 'Assigned', value: 'ASSIGNED', count: counts.ASSIGNED },
    { label: 'In Progress', value: 'IN_PROGRESS', count: counts.IN_PROGRESS },
    {
      label: 'Awaiting Review',
      value: 'AWAITING_ADMIN_REVIEW',
      count: counts.AWAITING_ADMIN_REVIEW,
    },
    { label: 'Completed', value: 'COMPLETED', count: counts.COMPLETED },
  ];

  const priorityOptions: FilterChipOption<PriorityFilter>[] = [
    { label: 'All Priorities', value: 'ALL' },
    { label: 'Urgent', value: 'URGENT' },
    { label: 'High', value: 'HIGH' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'Low', value: 'LOW' },
  ];

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (selectedStatus === 'COMPLETED') {
        if (job.status !== 'RESOLVED' && job.status !== 'CLOSED') return false;
      } else if (selectedStatus !== 'ALL' && job.status !== selectedStatus) {
        return false;
      }

      if (priorityFilter !== 'ALL' && job.priority !== priorityFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          job.ticketNumber.toLowerCase().includes(q) ||
          job.customerName.toLowerCase().includes(q) ||
          (job.categoryLabel || '').toLowerCase().includes(q) ||
          job.description.toLowerCase().includes(q) ||
          (job.customerCity || '').toLowerCase().includes(q) ||
          (job.installationName || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [jobs, selectedStatus, priorityFilter, searchQuery]);

  if (isLoading && jobs.length === 0) {
    return <LoadingView message="Loading your assigned jobs..." color="navy" />;
  }

  if (error && jobs.length === 0) {
    return (
      <ErrorView
        message={error || 'Unable to load assigned tickets.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <Text style={styles.pageTitle}>My Assigned Jobs</Text>
      <Text style={styles.pageSubtitle}>
        Service tickets assigned to your technician account.
      </Text>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search ticket #ID, customer, or address..."
      />

      <AdminFilterChips
        options={statusOptions}
        selectedValue={selectedStatus}
        onSelect={(val) => setStatusOverride(val)}
      />

      <AdminFilterChips
        options={priorityOptions}
        selectedValue={priorityFilter}
        onSelect={setPriorityFilter}
      />

      {(selectedStatus !== 'ALL' ||
        priorityFilter !== 'ALL' ||
        searchQuery.trim().length > 0) && (
        <View style={styles.filterSummaryRow}>
          <Text style={styles.filterSummaryText}>
            Showing {filteredJobs.length} of {jobs.length} assigned jobs
          </Text>
          <TouchableOpacity
            onPress={() => {
              setStatusOverride('ALL');
              setPriorityFilter('ALL');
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
        data={filteredJobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TechnicianJobCard
            job={item}
            onPress={() => router.push(`/(technician)/jobs/${item.id}` as any)}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="construct-outline"
            title={
              jobs.length === 0 ? 'No Assigned Tickets Yet' : 'No Matching Jobs'
            }
            description={
              jobs.length === 0
                ? 'You currently have no service tickets assigned to you.'
                : 'Try clearing your status, priority, or search filters.'
            }
            actionTitle={jobs.length === 0 ? undefined : 'Reset Filters'}
            onAction={
              jobs.length === 0
                ? undefined
                : () => {
                    setStatusOverride('ALL');
                    setPriorityFilter('ALL');
                    setSearchQuery('');
                  }
            }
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
    marginBottom: spacing.sm + 2,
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
