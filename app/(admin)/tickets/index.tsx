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
import {
  AdminFilterChips,
  AdminSearchBar,
  FilterChipOption,
} from '../../../components/admin/AdminControls';
import { AdminTicketRowCard } from '../../../components/admin/AdminTicketRowCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { adminService } from '../../../services/admin/adminService';
import { AdminTicket, TicketPriority } from '../../../types/admin';
import { TicketStatus } from '../../../types/ticket';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type StatusFilter = TicketStatus | 'ALL' | 'OPEN_PENDING';
type PriorityFilter = TicketPriority | 'ALL';

export default function AdminTicketsListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [statusOverride, setStatusOverride] = useState<StatusFilter | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const selectedStatus: StatusFilter = useMemo(() => {
    if (statusOverride !== null) return statusOverride;
    if (
      params.status === 'OPEN_PENDING' ||
      params.status === 'RAISED' ||
      params.status === 'ASSIGNED' ||
      params.status === 'IN_PROGRESS' ||
      params.status === 'AWAITING_ADMIN_REVIEW' ||
      params.status === 'RESOLVED' ||
      params.status === 'CLOSED'
    ) {
      return params.status;
    }
    return 'ALL';
  }, [statusOverride, params.status]);

  const loadTickets = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const data = await adminService.getTickets();
      setTickets(data);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService
      .getTickets()
      .then((data) => {
        if (active) {
          setTickets(data);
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
      adminService
        .getTickets()
        .then(setTickets)
        .catch(() => {});
    }, [])
  );

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: tickets.length,
      OPEN_PENDING: 0,
      RAISED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      AWAITING_ADMIN_REVIEW: 0,
      RESOLVED: 0,
      CLOSED: 0,
    };
    tickets.forEach((t) => {
      counts[t.status] += 1;
      if (t.status === 'RAISED' || t.status === 'ASSIGNED') {
        counts.OPEN_PENDING += 1;
      }
    });
    return counts;
  }, [tickets]);

  const statusOptions: FilterChipOption<StatusFilter>[] = [
    { label: 'All', value: 'ALL', count: statusCounts.ALL },
    { label: 'Open & Pending', value: 'OPEN_PENDING', count: statusCounts.OPEN_PENDING },
    { label: 'Raised', value: 'RAISED', count: statusCounts.RAISED },
    { label: 'Assigned', value: 'ASSIGNED', count: statusCounts.ASSIGNED },
    { label: 'In Progress', value: 'IN_PROGRESS', count: statusCounts.IN_PROGRESS },
    { label: 'Awaiting Review', value: 'AWAITING_ADMIN_REVIEW', count: statusCounts.AWAITING_ADMIN_REVIEW },
    { label: 'Resolved', value: 'RESOLVED', count: statusCounts.RESOLVED },
    { label: 'Closed', value: 'CLOSED', count: statusCounts.CLOSED },
  ];

  const priorityOptions: FilterChipOption<PriorityFilter>[] = [
    { label: 'All Priorities', value: 'ALL' },
    { label: 'Urgent', value: 'URGENT' },
    { label: 'High', value: 'HIGH' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'Low', value: 'LOW' },
  ];

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      if (selectedStatus === 'OPEN_PENDING') {
        if (ticket.status !== 'RAISED' && ticket.status !== 'ASSIGNED') return false;
      } else if (selectedStatus !== 'ALL' && ticket.status !== selectedStatus) {
        return false;
      }

      if (priorityFilter !== 'ALL' && ticket.priority !== priorityFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          ticket.ticketNumber.toLowerCase().includes(q) ||
          ticket.customerName.toLowerCase().includes(q) ||
          (ticket.categoryLabel || '').toLowerCase().includes(q) ||
          ticket.description.toLowerCase().includes(q) ||
          (ticket.technician?.name || '').toLowerCase().includes(q) ||
          (ticket.customerCity || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [tickets, selectedStatus, priorityFilter, searchQuery]);

  if (isLoading && tickets.length === 0) {
    return <LoadingView message="Loading service tickets..." color="navy" />;
  }

  if (error && tickets.length === 0) {
    return (
      <ErrorView
        message="Unable to load service tickets."
        onRetry={() => loadTickets(false)}
      />
    );
  }

  const unassignedCount = tickets.filter((t) => !t.technician).length;

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Service Tickets</Text>
          <Text style={styles.pageSubtitle}>
            Monitor issues, assign technicians & verify repairs.
          </Text>
        </View>
        {unassignedCount > 0 ? (
          <TouchableOpacity
            style={styles.unassignedAlertPill}
            onPress={() => setStatusOverride('RAISED')}
            activeOpacity={0.75}
          >
            <Ionicons name="alert-circle" size={14} color="#B42318" />
            <Text style={styles.unassignedAlertText}>{unassignedCount} Unassigned</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search #ID, customer, issue, or technician..."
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

      {(selectedStatus !== 'ALL' || priorityFilter !== 'ALL' || searchQuery.trim().length > 0) && (
        <View style={styles.filterSummaryRow}>
          <Text style={styles.filterSummaryText}>
            Showing {filteredTickets.length} of {tickets.length} tickets
          </Text>
          <TouchableOpacity
            onPress={() => {
              setStatusOverride('ALL');
              setPriorityFilter('ALL');
              setSearchQuery('');
            }}
          >
            <Text style={styles.resetText}>Reset Filters</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredTickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <AdminTicketRowCard
            ticket={item}
            onPress={() => router.push(`/(admin)/tickets/${item.id}` as any)}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="No Matching Tickets"
            description="No service tickets match your current status, priority, or search criteria."
            actionTitle="Reset Filters"
            onAction={() => {
              setStatusOverride('ALL');
              setPriorityFilter('ALL');
              setSearchQuery('');
            }}
            style={styles.emptyBox}
          />
        }
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        refreshing={isRefreshing}
        onRefresh={() => loadTickets(true)}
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
  headerContainer: {
    marginBottom: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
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
  unassignedAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  unassignedAlertText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B42318',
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
  emptyBox: {
    paddingVertical: spacing['2xl'],
  },
});
