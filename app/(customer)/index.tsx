import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { colors } from '../../constants/colors';
import { spacing } from '../../constants/theme';
import { BRAND } from '../../constants/brand';
import { useAuth } from '../../hooks/useAuth';
import { ticketService } from '../../services/tickets/ticketService';
import { Ticket, TicketStatus } from '../../types';
import { formatRelativeTime, getTicketCategoryLabel } from '../../utils/formatters';

interface CustomerStatusMeta {
  label: string;
  bg: string;
  border: string;
  text: string;
}

const getCustomerHomeStatusMeta = (status: TicketStatus | string): CustomerStatusMeta => {
  switch (status) {
    case 'RAISED':
      return {
        label: 'Raised',
        bg: '#EFF8FF',
        border: '#B2DDFF',
        text: '#175CD3',
      };
    case 'ASSIGNED':
    case 'IN_PROGRESS':
    case 'AWAITING_ADMIN_REVIEW':
      return {
        label:
          status === 'ASSIGNED'
            ? 'Assigned'
            : status === 'AWAITING_ADMIN_REVIEW'
              ? 'Under Review'
              : 'In Progress',
        bg: '#FEFDF0',
        border: '#F9DBAF',
        text: '#B54708',
      };
    case 'RESOLVED':
      return {
        label: 'Resolved',
        bg: '#ECFDF3',
        border: '#A6F4C5',
        text: '#027A48',
      };
    case 'CLOSED':
      return {
        label: 'Closed',
        bg: '#F2F4F7',
        border: '#D0D5DD',
        text: '#475467',
      };
    default:
      return {
        label: String(status).replace(/_/g, ' '),
        bg: '#F2F4F7',
        border: '#D0D5DD',
        text: '#475467',
      };
  }
};

const getActiveTicketNextStep = (ticket: Ticket): string => {
  if (ticket.status === 'IN_PROGRESS') {
    return ticket.technician?.name
      ? `Technician on site · ${ticket.technician.name}`
      : 'Repair work is currently in progress';
  }
  if (ticket.status === 'AWAITING_ADMIN_REVIEW') {
    return ticket.technician?.name
      ? `Work submitted by ${ticket.technician.name} · Admin quality review`
      : 'Repair report submitted · Under admin review';
  }
  if (ticket.status === 'ASSIGNED') {
    return ticket.technician?.name
      ? `Technician assigned · ${ticket.technician.name}`
      : 'Technician assigned · Visit being scheduled';
  }
  return 'Request logged · Awaiting technician assignment';
};

export default function CustomerHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useAuth();

  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => new Date().toISOString());
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    }
    setError(false);

    try {
      const ticketsResult = await ticketService.getTickets();
      setAllTickets(ticketsResult.items || []);
      setLastSyncedAt(new Date().toISOString());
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
      .then((ticketsResult) => {
        if (active) {
          setAllTickets(ticketsResult.items || []);
          setLastSyncedAt(new Date().toISOString());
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
            setLastSyncedAt(new Date().toISOString());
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

  // Consistent Service Metrics derived directly from Customer's live ticket records
  const serviceMetrics = useMemo(() => {
    const total = allTickets.length;
    const pending = allTickets.filter((t) => t.status === 'RAISED').length;
    const active = allTickets.filter((t) =>
      ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_ADMIN_REVIEW'].includes(t.status)
    ).length;
    const done = allTickets.filter((t) =>
      ['RESOLVED', 'CLOSED'].includes(t.status)
    ).length;
    return { total, active, done, pending };
  }, [allTickets]);

  // Primary active ticket for the Active Ticket Status section (only non-completed tickets)
  const primaryActiveTicket = useMemo(() => {
    const openTickets = allTickets.filter((t) =>
      ['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_ADMIN_REVIEW'].includes(t.status)
    );
    return (
      openTickets.find((t) => t.status === 'IN_PROGRESS') ||
      openTickets.find((t) => t.status === 'AWAITING_ADMIN_REVIEW') ||
      openTickets.find((t) => t.status === 'ASSIGNED') ||
      openTickets[0] ||
      null
    );
  }, [allTickets]);

  // Latest two relevant ticket activity items sorted newest updated first
  const recentActivityTickets = useMemo(() => {
    return [...allTickets]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 2);
  }, [allTickets]);

  if (isLoading) {
    return <LoadingView message="Loading your solar service hub..." />;
  }

  if (error) {
    return <ErrorView message="Could not load your service summary" onRetry={() => loadData(false)} />;
  }

  const activeStatusMeta = primaryActiveTicket
    ? getCustomerHomeStatusMeta(primaryActiveTicket.status)
    : null;

  return (
    <ScreenWrapper
      scrollable
      isRefreshing={isRefreshing}
      onRefresh={() => loadData(true)}
      disableContentPadding
      contentContainerStyle={styles.scrollContent}
      edges={['bottom']}
      statusBarStyle="dark"
    >
      <RNStatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <StatusBar style="dark" />

      {/* 1. Brand Header & Approved Solar House Hero */}
      <View style={styles.heroSection}>
        <Image
          source={require('../../assets/solar-house-hero.png')}
          style={styles.heroImage}
          resizeMode="cover"
          accessible
          accessibilityLabel="Modern residential house with rooftop solar panels"
        />

        <View
          style={[
            styles.heroLogoOverlay,
            {
              paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 14 : 10) + 4,
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.brandRow}>
            <View style={styles.logoWrapper}>
              <Image
                source={require('../../assets/brand/logo-circular.png')}
                style={styles.brandLogo}
                resizeMode="contain"
                accessible
                accessibilityLabel="SP Solar Solutions circular logo"
              />
            </View>

            <View style={styles.brandTextColumn}>
              <Text style={styles.brandTitle} numberOfLines={1}>
                {BRAND.name}
              </Text>
              <Text style={styles.brandTagline} numberOfLines={1}>
                {BRAND.tagline}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 2. Main Dashboard Content */}
      <View style={styles.dashboardBody}>
        {/* A. Service Metrics White Card */}
        <View style={styles.serviceMetricsCard}>
          <View style={styles.serviceMetricsHeader}>
            <Text style={styles.serviceMetricsTitle}>Service Metrics</Text>
          </View>

          <View style={styles.metricsRow}>
            <TouchableOpacity
              style={styles.metricColumn}
              activeOpacity={0.7}
              onPress={() =>
                router.navigate({
                  pathname: '/(customer)/tickets',
                  params: { status: 'ALL' },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel={`Total tickets: ${serviceMetrics.total}`}
            >
              <Text style={[styles.metricValue, { color: '#001735' }]}>
                {serviceMetrics.total}
              </Text>
              <Text style={styles.metricLabel}>Total</Text>
            </TouchableOpacity>

            <View style={styles.metricDivider} />

            <TouchableOpacity
              style={styles.metricColumn}
              activeOpacity={0.7}
              onPress={() =>
                router.navigate({
                  pathname: '/(customer)/tickets',
                  params: { status: 'IN_PROGRESS' },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel={`Active tickets: ${serviceMetrics.active}`}
            >
              <Text style={[styles.metricValue, { color: '#DDA746' }]}>
                {serviceMetrics.active}
              </Text>
              <Text style={styles.metricLabel}>Active</Text>
            </TouchableOpacity>

            <View style={styles.metricDivider} />

            <TouchableOpacity
              style={styles.metricColumn}
              activeOpacity={0.7}
              onPress={() =>
                router.navigate({
                  pathname: '/(customer)/tickets',
                  params: { status: 'RESOLVED' },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel={`Done tickets: ${serviceMetrics.done}`}
            >
              <Text style={[styles.metricValue, { color: '#16A34A' }]}>
                {serviceMetrics.done}
              </Text>
              <Text style={styles.metricLabel}>Done</Text>
            </TouchableOpacity>

            <View style={styles.metricDivider} />

            <TouchableOpacity
              style={styles.metricColumn}
              activeOpacity={0.7}
              onPress={() =>
                router.navigate({
                  pathname: '/(customer)/tickets',
                  params: { status: 'RAISED' },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel={`Pending tickets: ${serviceMetrics.pending}`}
            >
              <Text style={[styles.metricValue, { color: '#667085' }]}>
                {serviceMetrics.pending}
              </Text>
              <Text style={styles.metricLabel}>Pending</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.metricsFootnote}>
            Updated {formatRelativeTime(lastSyncedAt)} · Total tickets managed
          </Text>
        </View>

        {/* B. Raise an Issue CTA */}
        <TouchableOpacity
          style={styles.raiseIssueActionCard}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/(customer)/raise-issue',
              params: { from: 'home' },
            } as any)
          }
          accessibilityRole="button"
          accessibilityLabel="Raise an Issue: Report a service or maintenance issue"
        >
          <View style={styles.raiseIssueIconBadge}>
            <Ionicons name="add" size={25} color={colors.navy[900]} />
          </View>

          <View style={styles.raiseIssueTextCol}>
            <Text style={styles.raiseIssueTitle}>Raise an Issue</Text>
            <Text style={styles.raiseIssueSubtitle}>Report a service or maintenance issue</Text>
          </View>

          <View style={styles.raiseIssueArrowWrapper}>
            <Ionicons name="arrow-forward" size={18} color="#94A3B8" />
          </View>
        </TouchableOpacity>

        {/* C. Active Ticket Status */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Active Ticket Status</Text>

          {primaryActiveTicket && activeStatusMeta ? (
            <TouchableOpacity
              style={styles.activeStatusCard}
              activeOpacity={0.78}
              onPress={() =>
                router.push({
                  pathname: '/(customer)/tickets/[id]',
                  params: { id: primaryActiveTicket.id, from: 'home' },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel={`Active ticket #${primaryActiveTicket.ticketNumber}: ${getTicketCategoryLabel(primaryActiveTicket.category) || primaryActiveTicket.categoryLabel}`}
            >
              <View style={styles.activeStatusTopRow}>
                <Text style={styles.activeStatusTitle} numberOfLines={1}>
                  {getTicketCategoryLabel(primaryActiveTicket.category) ||
                    primaryActiveTicket.categoryLabel ||
                    'Solar Service Request'}
                </Text>

                <View
                  style={[
                    styles.statusTagPill,
                    {
                      backgroundColor: activeStatusMeta.bg,
                      borderColor: activeStatusMeta.border,
                    },
                  ]}
                >
                  <Text style={[styles.statusTagText, { color: activeStatusMeta.text }]}>
                    {activeStatusMeta.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.activeStatusMeta} numberOfLines={1}>
                Ticket #{primaryActiveTicket.ticketNumber} · Updated{' '}
                {formatRelativeTime(primaryActiveTicket.updatedAt)}
              </Text>

              {primaryActiveTicket.description ? (
                <Text style={styles.activeStatusDesc} numberOfLines={2}>
                  {primaryActiveTicket.description}
                </Text>
              ) : null}

              <Text style={styles.activeStatusNextStep} numberOfLines={1}>
                {getActiveTicketNextStep(primaryActiveTicket)}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardTitle}>No active service tickets</Text>
              <Text style={styles.emptyCardSubtitle}>
                All your solar service requests are currently resolved. Tap Raise an Issue if you need assistance.
              </Text>
            </View>
          )}
        </View>

        {/* D. Recent Service Activity (Latest 2) */}
        <View style={styles.recentActivitySection}>
          <View style={styles.recentActivityHeaderRow}>
            <View style={styles.recentActivityTitleGroup}>
              <Text style={styles.sectionHeadingNoMargin}>Recent Service Activity</Text>
            </View>

            <TouchableOpacity
              onPress={() => router.navigate('/(customer)/tickets' as any)}
              style={styles.viewAllActionBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="View All Service Tickets"
            >
              <Text style={styles.viewAllActionText}>View All</Text>
              <Ionicons
                name="arrow-forward"
                size={13}
                color={colors.gold[600]}
                style={{ marginLeft: 3 }}
              />
            </TouchableOpacity>
          </View>

          {recentActivityTickets.length > 0 ? (
            <View style={styles.recentActivityList}>
              {recentActivityTickets.map((item) => {
                const statusMeta = getCustomerHomeStatusMeta(item.status);
                const categoryTitle =
                  getTicketCategoryLabel(item.category) ||
                  item.categoryLabel ||
                  'Solar Service Request';
                const isDone = item.status === 'RESOLVED' || item.status === 'CLOSED';
                const timeTimestamp = isDone
                  ? item.resolvedAt || item.closedAt || item.updatedAt
                  : item.updatedAt;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.recentTicketCard}
                    activeOpacity={0.75}
                    onPress={() =>
                      router.push({
                        pathname: '/(customer)/tickets/[id]',
                        params: { id: item.id, from: 'home' },
                      } as any)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Ticket #${item.ticketNumber}: ${categoryTitle}`}
                  >
                    <View style={styles.recentTicketInfoCol}>
                      <Text style={styles.recentTicketTitle} numberOfLines={1}>
                        {categoryTitle}
                      </Text>
                      <Text style={styles.recentTicketMeta} numberOfLines={1}>
                        Ticket #{item.ticketNumber} · {isDone ? 'Completed' : 'Updated'}{' '}
                        {formatRelativeTime(timeTimestamp)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusTagPill,
                        {
                          backgroundColor: statusMeta.bg,
                          borderColor: statusMeta.border,
                        },
                      ]}
                    >
                      <Text style={[styles.statusTagText, { color: statusMeta.text }]}>
                        {statusMeta.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardTitle}>No recent service activity</Text>
              <Text style={styles.emptyCardSubtitle}>
                Service updates and ticket history will appear here once you raise a request.
              </Text>
            </View>
          )}
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 28,
    backgroundColor: colors.background,
  },

  /* 1. Brand Header & Hero */
  heroSection: {
    width: '100%',
    position: 'relative',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    aspectRatio: 456 / 270,
    minHeight: 196,
  },
  heroLogoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    alignItems: 'flex-start',
    zIndex: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.navy[900],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold[500],
  },
  brandLogo: {
    width: 34,
    height: 34,
  },
  brandTextColumn: {
    marginLeft: spacing.sm,
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontSize: 10.5,
    fontWeight: '500',
    color: colors.text.secondary,
    marginTop: 0.5,
    letterSpacing: 0.1,
  },

  /* 2. Dashboard Body */
  dashboardBody: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },

  /* A. Service Metrics Card */
  serviceMetricsCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    marginTop: -26,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E4E7EC',
    ...Platform.select({
      ios: {
        shadowColor: colors.navy[800],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: '0 2px 8px rgba(0, 23, 53, 0.05)',
      },
    }),
  },
  serviceMetricsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  serviceMetricsTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[900],
    letterSpacing: -0.2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 26,
    marginBottom: 2,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.text.secondary,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#EDF0F4',
    alignSelf: 'center',
  },
  metricsFootnote: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.text.secondary,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F2F4F7',
  },

  /* B. Raise an Issue CTA */
  raiseIssueActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#001735',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#002554',
    ...Platform.select({
      ios: {
        shadowColor: '#001126',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {
        boxShadow: '0 4px 12px rgba(0, 17, 38, 0.14)',
      },
    }),
  },
  raiseIssueIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F2C66D',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  raiseIssueTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  raiseIssueTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  raiseIssueSubtitle: {
    fontSize: 11.5,
    fontWeight: '400',
    color: '#94A3B8',
    letterSpacing: -0.1,
  },
  raiseIssueArrowWrapper: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  /* C. Active Ticket Status */
  sectionBlock: {
    marginBottom: 18,
  },
  sectionHeading: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#172033',
    letterSpacing: -0.2,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeadingNoMargin: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#172033',
    letterSpacing: -0.2,
  },
  activeStatusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E4E7EC',
    ...Platform.select({
      ios: {
        shadowColor: '#172033',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 1.5,
      },
      default: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  activeStatusTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  activeStatusTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#172033',
    letterSpacing: -0.15,
  },
  activeStatusMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: '#667085',
    marginBottom: 8,
  },
  activeStatusDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: '#344054',
    marginBottom: 8,
  },
  activeStatusNextStep: {
    fontSize: 12,
    fontWeight: '600',
    color: '#001735',
  },
  statusTagPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* D. Recent Service Activity */
  recentActivitySection: {
    marginBottom: 8,
  },
  recentActivityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  recentActivityTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  viewAllActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DDA746',
    letterSpacing: -0.1,
  },
  recentActivityList: {
    gap: 10,
  },
  recentTicketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E4E7EC',
    ...Platform.select({
      ios: {
        shadowColor: '#172033',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
      default: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  recentTicketInfoCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 10,
  },
  recentTicketTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#172033',
    letterSpacing: -0.1,
    marginBottom: 2,
  },
  recentTicketMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#667085',
    letterSpacing: -0.1,
  },

  /* Empty States */
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E4E7EC',
  },
  emptyCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#172033',
    marginBottom: 4,
  },
  emptyCardSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#667085',
  },
});
