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
  FieldSearchBar,
} from '../../../components/field';
import { TechnicianJobCard } from '../../../components/technician/TechnicianJobCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTechnicianJobs } from '../../../hooks/useTechnician';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';
import { fieldLayout, fieldTypography } from '../../../constants/fieldTheme';

type JobFilter = 'ALL' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';

interface JobFilterOption {
  label: string;
  value: JobFilter;
  count: number;
}

export default function TechnicianJobsListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const { jobs, isLoading, isRefreshing, error, refresh } = useTechnicianJobs();
  const [statusOverride, setStatusOverride] = useState<{
    value: JobFilter;
    paramKey?: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  // Only four filters exist: All, Assigned, In Progress, Completed.
  // Awaiting-review jobs remain visible under All with their Awaiting Review status badge.
  const selectedStatus: JobFilter = useMemo(() => {
    if (statusOverride && statusOverride.paramKey === params.status) {
      return statusOverride.value;
    }
    if (params.status === 'ASSIGNED') return 'ASSIGNED';
    if (params.status === 'IN_PROGRESS') return 'IN_PROGRESS';
    if (
      params.status === 'COMPLETED' ||
      params.status === 'RESOLVED' ||
      params.status === 'CLOSED'
    ) {
      return 'COMPLETED';
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const counts = useMemo(() => {
    let assigned = 0;
    let inProgress = 0;
    let completed = 0;

    jobs.forEach((j) => {
      if (j.status === 'ASSIGNED') {
        assigned += 1;
      } else if (j.status === 'IN_PROGRESS') {
        inProgress += 1;
      } else if (j.status === 'RESOLVED' || j.status === 'CLOSED') {
        // Jobs awaiting Admin review are intentionally excluded from Completed.
        completed += 1;
      }
    });

    return {
      ALL: jobs.length,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      COMPLETED: completed,
    };
  }, [jobs]);

  const filterOptions: JobFilterOption[] = [
    { label: 'All', value: 'ALL', count: counts.ALL },
    { label: 'Assigned', value: 'ASSIGNED', count: counts.ASSIGNED },
    { label: 'In Progress', value: 'IN_PROGRESS', count: counts.IN_PROGRESS },
    { label: 'Completed', value: 'COMPLETED', count: counts.COMPLETED },
  ];

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (selectedStatus === 'ASSIGNED' && job.status !== 'ASSIGNED') {
        return false;
      }
      if (selectedStatus === 'IN_PROGRESS' && job.status !== 'IN_PROGRESS') {
        return false;
      }
      if (
        selectedStatus === 'COMPLETED' &&
        job.status !== 'RESOLVED' &&
        job.status !== 'CLOSED'
      ) {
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
  }, [jobs, selectedStatus, searchQuery]);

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

  const hasActiveFilter =
    selectedStatus !== 'ALL' || searchQuery.trim().length > 0;

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.introRow}>
        <Text style={styles.pageTitle}>My Jobs</Text>
        <Text style={styles.pageSubtitle}>
          Service jobs assigned to your account.
        </Text>
      </View>

      <FieldSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search ticket ID, customer, or location..."
      />

      <View style={styles.filterRow}>
        {filterOptions.map((option) => {
          const isSelected = option.value === selectedStatus;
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
            Showing {filteredJobs.length} of {jobs.length} jobs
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
    filterOptions.find((f) => f.value === selectedStatus)?.label || selectedStatus;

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
              jobs.length === 0
                ? 'No Assigned Jobs Yet'
                : searchQuery.trim()
                  ? 'No Matching Jobs'
                  : `No ${selectedLabel} Jobs`
            }
            description={
              jobs.length === 0
                ? 'You currently have no service jobs assigned to you.'
                : searchQuery.trim()
                  ? `No jobs match "${searchQuery.trim()}" under ${selectedLabel}.`
                  : `There are currently no jobs with status "${selectedLabel}".`
            }
            actionTitle={jobs.length === 0 ? undefined : 'Show All Jobs'}
            onAction={
              jobs.length === 0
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
    paddingHorizontal: 9,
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
    fontSize: 11,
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
