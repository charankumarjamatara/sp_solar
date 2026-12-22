import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { TicketCard } from '../../../components/tickets/TicketCard';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { useAuth } from '../../../hooks/useAuth';
import { ticketService } from '../../../services/tickets/ticketService';
import { Ticket, TicketStatus } from '../../../types';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

type TicketFilterGroup = 'ALL' | 'RAISED' | 'IN_PROGRESS' | 'COMPLETED';

interface FilterOption {
  label: string;
  value: TicketFilterGroup;
}

const FILTER_OPTIONS: FilterOption[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Raised', value: 'RAISED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
];

const mapRouteStatusToFilter = (statusParam?: string): TicketFilterGroup => {
  const normalized = (statusParam || '').toUpperCase();
  if (['RESOLVED', 'CLOSED', 'COMPLETED', 'DONE'].includes(normalized)) {
    return 'COMPLETED';
  }
  if (['IN_PROGRESS', 'ASSIGNED', 'AWAITING_ADMIN_REVIEW', 'ACTIVE'].includes(normalized)) {
    return 'IN_PROGRESS';
  }
  if (['RAISED', 'PENDING'].includes(normalized)) {
    return 'RAISED';
  }
  return 'ALL';
};

const matchesFilterGroup = (status: TicketStatus, group: TicketFilterGroup): boolean => {
  switch (group) {
    case 'RAISED':
      return status === 'RAISED';
    case 'IN_PROGRESS':
      return ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_ADMIN_REVIEW'].includes(status);
    case 'COMPLETED':
      return ['RESOLVED', 'CLOSED'].includes(status);
    case 'ALL':
    default:
      return true;
  }
};

export default function MyTicketsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();
  const { customer } = useAuth();

  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [filterOverride, setFilterOverride] = useState<{
    param?: string;
    value: TicketFilterGroup;
  } | null>(null);

  const selectedFilter: TicketFilterGroup = useMemo(() => {
    if (filterOverride && filterOverride.param === params.status) {
      return filterOverride.value;
    }
    return mapRouteStatusToFilter(params.status);
  }, [filterOverride, params.status]);

  const setSelectedFilter = useCallback(
    (val: TicketFilterGroup) => {
      setFilterOverride({ param: params.status, value: val });
    },
    [params.status]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const fetchTickets = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    }
    setError(false);

    try {
      const response = await ticketService.getTickets();
      setAllTickets(response.items || []);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    ticketService
      .getTickets()
      .then((res) => {
        if (active) {
          setAllTickets(res.items || []);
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
      let active = true;
      ticketService
        .getTickets()
        .then((res) => {
          if (active && res.items) {
            setAllTickets(res.items);
          }
        })
        .catch(() => {
          // Keep existing data on background focus error
        });

      return () => {
        active = false;
      };
    }, [])
  );

  // Compute live filter counts across the 4 groups
  const filterCounts = useMemo(() => {
    return {
      ALL: allTickets.length,
      RAISED: allTickets.filter((t) => matchesFilterGroup(t.status, 'RAISED')).length,
      IN_PROGRESS: allTickets.filter((t) => matchesFilterGroup(t.status, 'IN_PROGRESS')).length,
      COMPLETED: allTickets.filter((t) => matchesFilterGroup(t.status, 'COMPLETED')).length,
    };
  }, [allTickets]);

  // Combined 4-group status filter + search query
  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allTickets.filter((ticket) => {
      if (!matchesFilterGroup(ticket.status, selectedFilter)) {
        return false;
      }

      if (query) {
        const num = (ticket.ticketNumber || '').toLowerCase();
        const id = (ticket.id || '').toLowerCase();
        const cat = (ticket.category || '').toLowerCase();
        const label = (ticket.categoryLabel || '').toLowerCase();
        const desc = (ticket.description || '').toLowerCase();

        return (
          num.includes(query) ||
          id.includes(query) ||
          cat.includes(query) ||
          label.includes(query) ||
          desc.includes(query)
        );
      }

      return true;
    });
  }, [allTickets, selectedFilter, searchQuery]);

  if (isLoading && allTickets.length === 0) {
    return <LoadingView message="Loading your service requests..." />;
  }

  if (error && allTickets.length === 0) {
    return (
      <ErrorView
        message="Unable to load your service requests."
        onRetry={() => fetchTickets(false)}
      />
    );
  }

  const renderListHeader = () => (
    <View style={styles.headerContainer}>
      {/* 1. Title, Subtitle & + Raise Issue Button */}
      <View style={styles.introRow}>
        <View style={styles.introTextWrapper}>
          <Text style={styles.introTitle}>My Service Tickets</Text>
          <Text style={styles.introSubtitle}>
            Track and manage your residential solar requests.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.raiseHeaderButton}
          activeOpacity={0.8}
          onPress={() =>
            router.push({
              pathname: '/(customer)/raise-issue',
              params: { from: 'tickets' },
            } as any)
          }
          accessibilityRole="button"
          accessibilityLabel="Raise new ticket"
        >
          <Ionicons name="add" size={16} color={colors.navy[900]} />
          <Text style={styles.raiseHeaderButtonText}>Raise Issue</Text>
        </TouchableOpacity>
      </View>

      {/* 2. Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={18}
          color={colors.text.secondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by ticket ID, category, or description..."
          placeholderTextColor={colors.text.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="never"
        />
        {searchQuery.length > 0 ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Clear search text"
            style={styles.clearSearchButton}
          >
            <Ionicons name="close-circle" size={18} color={colors.text.secondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 3. Simplified 4-Filter Chips: All, Raised, In Progress, Completed */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((filter) => {
          const isSelected = selectedFilter === filter.value;
          const count = filterCounts[filter.value];

          return (
            <TouchableOpacity
              key={filter.value}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
              activeOpacity={0.75}
              onPress={() => setSelectedFilter(filter.value)}
              accessibilityRole="button"
              accessibilityLabel={`Filter by ${filter.label}, ${count} tickets`}
            >
              {isSelected ? (
                <Ionicons
                  name="checkmark"
                  size={13}
                  color={colors.white}
                  style={styles.filterCheckIcon}
                />
              ) : null}
              <Text
                style={[
                  styles.filterChipLabel,
                  isSelected && styles.filterChipLabelActive,
                ]}
              >
                {filter.label}
              </Text>
              <Text
                style={[
                  styles.filterChipCount,
                  isSelected && styles.filterChipCountActive,
                ]}
              >
                ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderEmptyState = () => {
    if (searchQuery.trim().length > 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="search-outline" size={26} color={colors.navy[700]} />
          </View>
          <Text style={styles.emptyTitle}>No Matching Tickets Found</Text>
          <Text style={styles.emptySubtitle}>
            No service requests match &quot;{searchQuery}&quot;. Try a different ticket ID or keyword.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionButton}
            onPress={() => setSearchQuery('')}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyActionButtonText}>Clear Search</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (selectedFilter !== 'ALL') {
      const filterLabel =
        FILTER_OPTIONS.find((f) => f.value === selectedFilter)?.label || selectedFilter;
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="funnel-outline" size={26} color={colors.navy[700]} />
          </View>
          <Text style={styles.emptyTitle}>No {filterLabel} Tickets</Text>
          <Text style={styles.emptySubtitle}>
            There are currently no service requests in &quot;{filterLabel}&quot;.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionButton}
            onPress={() => setSelectedFilter('ALL')}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyActionButtonText}>Show All Tickets</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="shield-checkmark-outline" size={26} color={colors.feedback.success} />
        </View>
        <Text style={styles.emptyTitle}>No Service Requests Yet</Text>
        <Text style={styles.emptySubtitle}>
          Your solar installation is operating normally. If you ever need service or maintenance, raise an issue anytime.
        </Text>
        <TouchableOpacity
          style={styles.emptyActionButtonPrimary}
          onPress={() =>
            router.push({
              pathname: '/(customer)/raise-issue',
              params: { from: 'tickets' },
            } as any)
          }
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={18} color={colors.navy[900]} style={{ marginRight: 4 }} />
          <Text style={styles.emptyActionButtonPrimaryText}>Raise an Issue</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredTickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TicketCard
            ticket={item}
            customerName={customer?.name}
            onPress={() =>
              router.push({
                pathname: '/(customer)/tickets/[id]',
                params: { id: item.id },
              } as any)
            }
          />
        )}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContentContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={isRefreshing}
        onRefresh={() => fetchTickets(true)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContentContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing['4xl'],
    flexGrow: 1,
  },

  /* Header Section */
  headerContainer: {
    marginBottom: spacing.sm,
  },
  introRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    gap: 10,
  },
  introTextWrapper: {
    flex: 1,
  },
  introTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
    marginBottom: 3,
  },
  introSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    lineHeight: 17,
  },
  raiseHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold[500],
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    gap: 3,
    alignSelf: 'flex-start',
    marginTop: 2,
    flexShrink: 0,
    ...Platform.select({
      ios: {
        shadowColor: colors.gold[700],
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: '0 1px 3px rgba(221, 167, 70, 0.2)',
      },
    }),
  },
  raiseHeaderButtonText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.navy[900],
  },

  /* Search Input */
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: spacing.sm + 2,
    height: 44,
    marginBottom: spacing.sm + 2,
  },
  searchIcon: {
    marginRight: spacing.xs + 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: colors.text.primary,
    height: '100%',
  },
  clearSearchButton: {
    padding: 4,
    marginLeft: 4,
  },

  /* 4-Filter Chips */
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.xs,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 9,
    paddingVertical: 6.5,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  filterChipActive: {
    backgroundColor: colors.navy[800],
    borderColor: colors.navy[800],
  },
  filterCheckIcon: {
    marginRight: 3,
  },
  filterChipLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  filterChipLabelActive: {
    color: colors.white,
  },
  filterChipCount: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
    marginLeft: 3,
  },
  filterChipCountActive: {
    color: '#CBD5E1',
  },

  /* Empty States */
  emptyContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  emptyActionButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surfaceSubtle,
  },
  emptyActionButtonText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  emptyActionButtonPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold[500],
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: borderRadius.pill,
  },
  emptyActionButtonPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[900],
  },
});
