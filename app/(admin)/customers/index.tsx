import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { StatusPill } from '../../../components/ui/StatusPill';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { EmptyState } from '../../../components/ui/EmptyState';
import { AdminSearchBar } from '../../../components/admin/AdminControls';
import { adminService } from '../../../services/admin/adminService';
import { AdminCustomer } from '../../../types/admin';
import { formatCapacity } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

export default function AdminCustomersListScreen() {
  const router = useRouter();

  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadCustomers = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const data = await adminService.getCustomers();
      setCustomers(data);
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
      .getCustomers()
      .then((data) => {
        if (active) {
          setCustomers(data);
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
        .getCustomers()
        .then(setCustomers)
        .catch(() => {});
    }, [])
  );

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers;
    const q = searchQuery.trim().toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.address.city.toLowerCase().includes(q) ||
        c.address.street.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  if (isLoading && customers.length === 0) {
    return <LoadingView message="Loading customers..." color="navy" />;
  }

  if (error && customers.length === 0) {
    return (
      <ErrorView
        message="Unable to load registered customers."
        onRetry={() => loadCustomers(false)}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topTitleRow}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={18} color={colors.navy[800]} />
        </TouchableOpacity>
        <View style={styles.titleCol}>
          <Text style={styles.pageTitle}>Customers</Text>
          <Text style={styles.pageSubtitle}>
            {customers.length} registered accounts & solar sites
          </Text>
        </View>
      </View>

      <AdminSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search name, phone, email, or city..."
      />
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={filteredCustomers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <AppCard
            variant="elevated"
            style={styles.card}
            onPress={() => router.push(`/(admin)/customers/${item.id}` as any)}
          >
            <View style={styles.cardTop}>
              <AppAvatar name={item.name} url={item.avatarUrl} size={44} variant="navy" />
              <View style={styles.cardInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.customerName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.systemStatus ? (
                    <StatusPill status={item.systemStatus} size="sm" />
                  ) : null}
                </View>
                <Text style={styles.customerAddress} numberOfLines={1}>
                  {item.address.street}, {item.address.city}
                </Text>
                <Text style={styles.customerContact} numberOfLines={1}>
                  {item.phoneNumber} · {formatCapacity(item.totalCapacityKw)}
                </Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View style={styles.ticketStats}>
                <Text style={styles.ticketStatText}>
                  {item.totalTickets} Total Tickets
                </Text>
                {item.openTicketsCount > 0 ? (
                  <View style={styles.openBadge}>
                    <Text style={styles.openBadgeText}>
                      {item.openTicketsCount} Open
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.viewMore}>
                <Text style={styles.viewMoreText}>Details</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.navy[800]} />
              </View>
            </View>
          </AppCard>
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No Customers Found"
            description="No registered customers matched your search query."
            actionTitle="Clear Search"
            onAction={() => setSearchQuery('')}
          />
        }
        contentContainerStyle={styles.listContent}
        refreshing={isRefreshing}
        onRefresh={() => loadCustomers(true)}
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
  topTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginTop: 1,
  },
  card: {
    marginBottom: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: borderRadius.large,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginBottom: spacing.sm,
  },
  cardInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    flex: 1,
  },
  customerAddress: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  customerContact: {
    fontSize: 11.5,
    color: colors.text.muted,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  ticketStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ticketStatText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  openBadge: {
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[300],
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: borderRadius.pill,
  },
  openBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.gold[900],
  },
  viewMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewMoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
});
