import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { AppCard } from '../../components/ui/AppCard';
import { CustomerInitialAvatar } from '../../components/customer/CustomerInitialAvatar';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { Notification } from '../../types';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

const formatNotificationDate = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { customer } = useAuth();
  const [isNavigating, setIsNavigating] = useState(false);

  const {
    notifications,
    isLoading,
    isRefreshing,
    error,
    refresh,
  } = useNotifications();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleNotificationPress = (item: Notification) => {
    const ticketRef = item.ticketId?.trim() || item.ticketNumber?.trim();
    if (isNavigating || !ticketRef) return;
    setIsNavigating(true);
    try {
      router.push({
        pathname: '/(customer)/tickets/[id]',
        params: { id: ticketRef, from: 'notifications' },
      } as any);
    } finally {
      setTimeout(() => setIsNavigating(false), 300);
    }
  };

  if (isLoading && notifications.length === 0) {
    return <LoadingView message="Loading your notifications..." />;
  }

  if (error && notifications.length === 0) {
    return (
      <ScreenWrapper scrollable={false}>
        <View style={styles.errorContainer}>
          <ErrorView message={error} onRetry={refresh} />
        </View>
      </ScreenWrapper>
    );
  }

  const renderListHeader = () => (
    <View style={styles.headerContainer}>
      <Text style={styles.pageTitle}>Notifications</Text>
    </View>
  );

  const renderNotificationItem = ({ item }: { item: Notification }) => {
    const hasTicketRef = Boolean(item.ticketId);

    return (
      <AppCard
        style={styles.itemCard}
        variant="outlined"
        onPress={hasTicketRef ? () => handleNotificationPress(item) : undefined}
      >
        <View style={styles.itemRow}>
          <CustomerInitialAvatar
            name={customer?.name}
            size={38}
            style={styles.avatar}
          />

          <View style={styles.itemContentCol}>
            <View style={styles.itemHeaderRow}>
              <Text style={styles.itemTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.itemDateText}>
                {formatNotificationDate(item.createdAt)}
              </Text>
            </View>

            <Text style={styles.itemBodyText} numberOfLines={3}>
              {item.body}
            </Text>
          </View>
        </View>
      </AppCard>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Notifications Yet</Text>
      <Text style={styles.emptySubtitle}>
        Service updates and technician progress alerts will appear here when your requests are updated.
      </Text>
    </View>
  );

  return (
    <ScreenWrapper disableContentPadding style={styles.screen}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotificationItem}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContentContainer}
        refreshing={isRefreshing}
        onRefresh={refresh}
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
  errorContainer: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },

  /* Header */
  headerContainer: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.3,
  },

  /* Notification Card */
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: spacing.sm + 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatar: {
    marginRight: 12,
    marginTop: 1,
  },
  itemContentCol: {
    flex: 1,
    minWidth: 0,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.text.primary,
    lineHeight: 19,
  },
  itemDateText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.text.muted,
    marginTop: 2,
    flexShrink: 0,
  },
  itemBodyText: {
    fontSize: 13,
    lineHeight: 18.5,
    color: colors.text.secondary,
  },

  /* Empty State */
  emptyContainer: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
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
  },
});
