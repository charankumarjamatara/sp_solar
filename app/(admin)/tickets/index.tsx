import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { AdminTicketRowCard } from '../../../components/admin/AdminTicketRowCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { adminService } from '../../../services/admin/adminService';
import { AdminTicket } from '../../../types/admin';
import { colors } from '../../../constants/colors';
import { opLayout, opTypography } from '../../../constants/operationalTheme';

type TicketListFilter = 'ALL' | 'ASSIGNED' | 'COMPLETED' | 'RAISED';

const isTicketCompleted = (ticket: AdminTicket): boolean =>
  ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';

const isTicketAssignedOpen = (ticket: AdminTicket): boolean =>
  !isTicketCompleted(ticket) &&
  (ticket.status === 'ASSIGNED' ||
    ticket.status === 'IN_PROGRESS' ||
    ticket.status === 'AWAITING_ADMIN_REVIEW' ||
    Boolean(ticket.technician));

const isTicketRaisedUnassigned = (ticket: AdminTicket): boolean =>
  ticket.status === 'RAISED' && !ticket.technician;

export default function AdminTicketsListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();

  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [statusOverride, setStatusOverride] = useState<{
    value: TicketListFilter;
    paramKey?: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const selectedStatus: TicketListFilter = useMemo(() => {
    if (statusOverride && statusOverride.paramKey === params.status) {
      return statusOverride.value;
    }
    if (
      params.status === 'ASSIGNED' ||
      params.status === 'COMPLETED' ||
      params.status === 'RAISED' ||
      params.status === 'ALL'
    ) {
      return params.status;
    }
    if (params.status === 'RESOLVED' || params.status === 'CLOSED') {
      return 'COMPLETED';
    }
    if (
      params.status === 'IN_PROGRESS' ||
      params.status === 'AWAITING_ADMIN_REVIEW' ||
      params.status === 'OPEN_PENDING'
    ) {
      return 'ASSIGNED';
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
    const counts: Record<TicketListFilter, number> = {
      ALL: tickets.length,
      ASSIGNED: 0,
      COMPLETED: 0,
      RAISED: 0,
    };
    tickets.forEach((t) => {
      if (isTicketCompleted(t)) {
        counts.COMPLETED += 1;
      } else if (isTicketAssignedOpen(t)) {
        counts.ASSIGNED += 1;
      } else if (isTicketRaisedUnassigned(t)) {
        counts.RAISED += 1;
      }
    });
    return counts;
  }, [tickets]);

  const statusOptions: FilterChipOption<TicketListFilter>[] = [
    { label: 'All', value: 'ALL', count: statusCounts.ALL },
    { label: 'Assigned', value: 'ASSIGNED', count: statusCounts.ASSIGNED },
    { label: 'Completed', value: 'COMPLETED', count: statusCounts.COMPLETED },
    { label: 'Raised', value: 'RAISED', count: statusCounts.RAISED },
  ];

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      if (selectedStatus === 'ASSIGNED' && !isTicketAssignedOpen(ticket)) {
        return false;
      }
      if (selectedStatus === 'COMPLETED' && !isTicketCompleted(ticket)) {
        return false;
      }
      if (selectedStatus === 'RAISED' && !isTicketRaisedUnassigned(ticket)) {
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
  }, [tickets, selectedStatus, searchQuery]);

  if (isLoading && tickets.length === 0) {
    return <LoadingView message="Loading tickets..." color="navy" />;
  }

  if (error && tickets.length === 0) {
    return (
      <ErrorView
        message="Unable to load service tickets."
        onRetry={() => loadTickets(false)}
      />
    );
  }

  const unassignedCount = statusCounts.RAISED;

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Service Tickets</Text>
          <Text style={styles.pageSubtitle}>
            Assign technicians and check repair progress.
          </Text>
        </View>
        {unassignedCount > 0 ? (
          <TouchableOpacity
            style={styles.unassignedAlertPill}
            onPress={() =>
              setStatusOverride({ value: 'RAISED', paramKey: params.status })
            }
            activeOpacity={0.75}
          >
            <View style={styles.unassignedAlertDot} />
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
        onSelect={(val) =>
          setStatusOverride({ value: val, paramKey: params.status })
        }
      />

      {(selectedStatus !== 'ALL' || searchQuery.trim().length > 0) && (
        <View style={styles.filterSummaryRow}>
          <Text style={styles.filterSummaryText}>
            Showing {filteredTickets.length} of {tickets.length} tickets
          </Text>
          <TouchableOpacity
            onPress={() => {
              setStatusOverride({ value: 'ALL', paramKey: params.status });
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
            description="No service tickets match your selected filter or search."
            actionTitle="Show All"
            onAction={() => {
              setStatusOverride({ value: 'ALL', paramKey: params.status });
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
    paddingHorizontal: opLayout.screenPadding,
    paddingTop: 12,
    paddingBottom: 36,
    flexGrow: 1,
  },
  headerContainer: {
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  titleCol: {
    flex: 1,
  },
  pageTitle: {
    ...opTypography.pageTitle,
    color: colors.navy[800],
  },
  pageSubtitle: {
    ...opTypography.pageSubtitle,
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
    borderRadius: opLayout.pillRadius,
    gap: 6,
  },
  unassignedAlertDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#B42318',
  },
  unassignedAlertText: {
    ...opTypography.caption,
    fontSize: 11,
    fontWeight: '600',
    color: '#B42318',
  },
  filterSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
  },
  filterSummaryText: {
    ...opTypography.caption,
  },
  resetText: {
    ...opTypography.caption,
    fontWeight: '600',
    color: colors.gold[700],
  },
  emptyBox: {
    paddingVertical: 32,
  },
});
