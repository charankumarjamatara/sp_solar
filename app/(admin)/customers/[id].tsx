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
import { ScreenWrapper } from '../../../components/common/ScreenWrapper';
import { AppCard } from '../../../components/ui/AppCard';
import { AppAvatar } from '../../../components/ui/AppAvatar';
import { StatusPill } from '../../../components/ui/StatusPill';
import { LoadingView } from '../../../components/ui/LoadingState';
import { ErrorView } from '../../../components/ui/ErrorState';
import { AdminTicketRowCard } from '../../../components/admin/AdminTicketRowCard';
import { adminService } from '../../../services/admin/adminService';
import { AdminCustomer, AdminTicket } from '../../../types/admin';
import { formatCapacity, formatDate } from '../../../utils/formatters';
import { colors } from '../../../constants/colors';
import { borderRadius, spacing } from '../../../constants/theme';

export default function AdminCustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [customer, setCustomer] = useState<AdminCustomer | null>(null);
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (refresh = false) => {
      if (!id) return;
      if (refresh) setIsRefreshing(true);
      setError(null);
      try {
        const res = await adminService.getCustomerById(id);
        setCustomer(res.customer);
        setTickets(res.tickets);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load customer profile'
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
      .getCustomerById(id)
      .then((res) => {
        if (active) {
          setCustomer(res.customer);
          setTickets(res.tickets);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load customer profile'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading && !customer) {
    return <LoadingView message="Loading customer details..." color="navy" />;
  }

  if (error || !customer) {
    return (
      <ScreenWrapper
        headerProps={{
          title: 'Customer Profile',
          showBack: true,
          onBack: () => router.back(),
        }}
      >
        <ErrorView
          message={error || 'Customer not found.'}
          onRetry={() => loadData(false)}
        />
      </ScreenWrapper>
    );
  }

  const inst = customer.primaryInstallation;

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      onRefresh={() => loadData(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Bar */}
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
          <Text style={styles.headerEyebrow}>Customer Account</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {customer.name}
          </Text>
        </View>
        {customer.systemStatus ? (
          <StatusPill status={customer.systemStatus} size="sm" />
        ) : null}
      </View>

      <View style={styles.body}>
        {/* 1. Customer Contact & Address Card */}
        <AppCard variant="elevated" style={styles.card}>
          <View style={styles.profileRow}>
            <AppAvatar
              name={customer.name}
              url={customer.avatarUrl}
              size={56}
              variant="navy"
            />
            <View style={styles.profileInfo}>
              <Text style={styles.customerName}>{customer.name}</Text>
              <Text style={styles.joinedText}>
                Customer since {formatDate(customer.createdAt)}
              </Text>
            </View>
          </View>

          <View style={styles.addressBox}>
            <Ionicons
              name="location-outline"
              size={15}
              color={colors.navy[800]}
              style={{ marginTop: 1 }}
            />
            <Text style={styles.addressText}>
              {customer.address.street}, {customer.address.city},{' '}
              {customer.address.state} {customer.address.postalCode}
            </Text>
          </View>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`tel:${customer.phoneNumber}`)}
            >
              <Ionicons name="call-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactText}>{customer.phoneNumber}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL(`mailto:${customer.email}`)}
            >
              <Ionicons name="mail-outline" size={14} color={colors.navy[800]} />
              <Text style={styles.contactText} numberOfLines={1}>
                {customer.email}
              </Text>
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* 2. Solar Installation Details */}
        {inst ? (
          <AppCard variant="elevated" style={styles.card}>
            <View style={styles.sectionRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="sunny-outline" size={16} color={colors.navy[800]} />
              </View>
              <Text style={styles.cardTitle}>Solar Installation</Text>
            </View>

            <Text style={styles.systemName}>{inst.systemName}</Text>

            <View style={styles.specGrid}>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Total Capacity</Text>
                <Text style={styles.specVal}>{formatCapacity(inst.capacityKw)}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Panels</Text>
                <Text style={styles.specVal}>
                  {inst.panels.count}x {inst.panels.model}
                </Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specKey}>Inverter</Text>
                <Text style={styles.specVal}>
                  {inst.inverter.model} ({inst.inverter.status})
                </Text>
              </View>
              <View style={[styles.specRow, styles.specRowLast]}>
                <Text style={styles.specKey}>Warranty Until</Text>
                <Text style={styles.specVal}>
                  {formatDate(inst.warrantyExpiryDate)}
                </Text>
              </View>
            </View>
          </AppCard>
        ) : null}

        {/* 3. Service Ticket History */}
        <View style={styles.historyHeader}>
          <Text style={styles.historyTitle}>
            Service Ticket History ({tickets.length})
          </Text>
        </View>

        {tickets.length > 0 ? (
          tickets.map((ticket) => (
            <AdminTicketRowCard
              key={ticket.id}
              ticket={ticket}
              onPress={() => router.push(`/(admin)/tickets/${ticket.id}` as any)}
            />
          ))
        ) : (
          <AppCard variant="outlined" style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No service tickets recorded for this customer.
            </Text>
          </AppCard>
        )}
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
    marginRight: spacing.xs,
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
  customerName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.navy[800],
  },
  joinedText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm,
    borderRadius: borderRadius.medium,
    marginBottom: spacing.sm,
  },
  addressText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.text.primary,
    lineHeight: 18,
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
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.xs + 2,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  systemName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  specGrid: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.xs,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    gap: spacing.sm,
  },
  specRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  specKey: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
  specVal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
    textAlign: 'right',
    flex: 1,
  },
  historyHeader: {
    marginBottom: spacing.xs + 2,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
  },
  emptyCard: {
    padding: spacing.md,
    borderRadius: borderRadius.medium,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12.5,
    color: colors.text.secondary,
  },
});
