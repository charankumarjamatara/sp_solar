import React, { useCallback, useEffect, useState } from 'react';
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
import { StatusPill } from '../../components/ui/StatusPill';
import { LoadingView } from '../../components/ui/LoadingState';
import { ErrorView } from '../../components/ui/ErrorState';
import { colors } from '../../constants/colors';
import { spacing } from '../../constants/theme';
import { BRAND } from '../../constants/brand';
import { useAuth } from '../../hooks/useAuth';
import { mockDashboardService, DashboardData } from '../../services/mockDashboardService';
import { ticketService } from '../../services/tickets/ticketService';
import { Ticket } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';

export default function CustomerHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useAuth();

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    }
    setError(false);

    try {
      const [dashResult, ticketsResult] = await Promise.all([
        mockDashboardService.getDashboardData(),
        ticketService.getTickets(),
      ]);

      setDashboardData(dashResult);
      setAllTickets(ticketsResult.items || []);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      mockDashboardService.getDashboardData(),
      ticketService.getTickets(),
    ])
      .then(([dashResult, ticketsResult]) => {
        if (active) {
          setDashboardData(dashResult);
          setAllTickets(ticketsResult.items || []);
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

  // Refresh ticket data whenever the home screen comes into active focus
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
          // Keep previous tickets on background focus error
        });

      return () => {
        active = false;
      };
    }, [])
  );

  // Derive dynamic ticket statistics from existing data source
  const openCount = allTickets.filter(t =>
    ['RAISED', 'ASSIGNED', 'IN_PROGRESS'].includes(t.status)
  ).length;
  const resolvedCount = allTickets.filter(t =>
    ['RESOLVED', 'CLOSED'].includes(t.status)
  ).length;

  // Active or latest ticket for the primary preview card
  const activeTicket =
    allTickets.find(t => ['IN_PROGRESS', 'ASSIGNED', 'RAISED'].includes(t.status)) ||
    allTickets[0] ||
    dashboardData?.activeTicket ||
    null;

  // Energy overview metrics sourced from mock service with fallbacks
  const energyMetrics = dashboardData?.energyOverview || {
    usedAtHome: '12.6 kWh',
    storedEnergy: '3.9 kWh',
    exportedToGrid: '3.1 kWh',
  };

  if (isLoading && !dashboardData) {
    return <LoadingView message="Loading your solar dashboard..." />;
  }

  if (error && !dashboardData) {
    return (
      <ErrorView
        message="Unable to load your solar dashboard information."
        onRetry={() => loadData(false)}
      />
    );
  }

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      edges={['left', 'right']}
      onRefresh={() => loadData(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
      statusBarStyle="dark"
    >
      {/* Translucent Dark Status Bar on Android/iOS so hero image seamlessly covers behind status bar */}
      <RNStatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <StatusBar style="dark" />

      {/* 1 & 2. IMMERSIVE CONTINUOUS HERO SECTION WITH OVERLAID BRAND LOGO */}
      <View style={styles.heroSection}>
        <Image
          source={require('../../assets/solar-house-hero.png')}
          style={styles.heroImage}
          resizeMode="cover"
          accessible
          accessibilityLabel="Modern residential house with rooftop solar panels"
        />

        {/* Official SP Solar Solutions Brand Logo Overlay - Matched with other screens */}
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

      {/* 3. DASHBOARD BODY */}
      <View style={styles.dashboardBody}>
        {/* 3.A System Overview Card - Prominent white card overlapping the solar hero */}
        <View style={styles.systemOverviewCard}>
          <View style={styles.systemOverviewHeader}>
            <Ionicons name="layers-outline" size={17} color={colors.navy[900]} />
            <Text style={styles.systemOverviewTitle}>System Overview</Text>
          </View>

          <View style={styles.metricsRow}>
            {/* Metric 1: Used at Home */}
            <View style={styles.metricColumn}>
              <View style={styles.metricIconWrapper}>
                <Ionicons name="flash" size={18} color="#E5A83B" />
              </View>
              <Text style={styles.metricValue}>{energyMetrics.usedAtHome}</Text>
              <Text style={styles.metricLabel}>Used at Home</Text>
            </View>

            <View style={styles.metricDivider} />

            {/* Metric 2: Stored Energy */}
            <View style={styles.metricColumn}>
              <View style={styles.metricIconWrapper}>
                <Ionicons name="battery-charging" size={18} color="#E5A83B" />
              </View>
              <Text style={styles.metricValue}>{energyMetrics.storedEnergy}</Text>
              <Text style={styles.metricLabel}>Stored Energy</Text>
            </View>

            <View style={styles.metricDivider} />

            {/* Metric 3: Exported to Grid */}
            <View style={styles.metricColumn}>
              <View style={styles.metricIconWrapper}>
                <Ionicons name="git-network-outline" size={18} color="#E5A83B" />
              </View>
              <Text style={styles.metricValue}>{energyMetrics.exportedToGrid}</Text>
              <Text style={styles.metricLabel}>Exported to Grid</Text>
            </View>
          </View>
        </View>

        {/* 3.B Ticket Summary - Horizontally Aligned Active & Resolved Cards */}
        <View style={styles.ticketSummaryRow}>
          {/* Card 1: Active Tickets */}
          <TouchableOpacity
            style={styles.activeTicketsCard}
            activeOpacity={0.7}
            onPress={() => router.push({ pathname: '/(customer)/tickets', params: { status: 'IN_PROGRESS' } })}
            accessibilityRole="button"
            accessibilityLabel={`Active Tickets: ${openCount}`}
          >
            <View style={styles.activeTicketIconBadge}>
              <Ionicons name="construct" size={19} color="#B57914" />
            </View>
            <View style={styles.ticketSummaryTextCol}>
              <Text style={styles.ticketSummaryLabel}>Active Tickets</Text>
              <Text style={styles.ticketSummaryCount}>{openCount}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#B57914" style={styles.ticketSummaryChevron} />
          </TouchableOpacity>

          {/* Card 2: Resolved Tickets */}
          <TouchableOpacity
            style={styles.resolvedTicketsCard}
            activeOpacity={0.7}
            onPress={() => router.push({ pathname: '/(customer)/tickets', params: { status: 'RESOLVED' } })}
            accessibilityRole="button"
            accessibilityLabel={`Resolved Tickets: ${resolvedCount}`}
          >
            <View style={styles.resolvedTicketIconBadge}>
              <Ionicons name="checkmark-circle" size={19} color="#12B76A" />
            </View>
            <View style={styles.ticketSummaryTextCol}>
              <Text style={styles.ticketSummaryLabel}>Resolved Tickets</Text>
              <Text style={styles.ticketSummaryCount}>{resolvedCount}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#12B76A" style={styles.ticketSummaryChevron} />
          </TouchableOpacity>
        </View>

        {/* 3.C Raise an Issue CTA - Prominent Full-Width Navy Action Card */}
        <TouchableOpacity
          style={styles.raiseIssueActionCard}
          activeOpacity={0.85}
          onPress={() => router.push('/(customer)/raise-issue')}
          accessibilityRole="button"
          accessibilityLabel="Raise an Issue: Report a service or maintenance issue"
        >
          <View style={styles.raiseIssueIconBadge}>
            <Ionicons name="add" size={26} color={colors.navy[900]} />
          </View>

          <View style={styles.raiseIssueTextCol}>
            <Text style={styles.raiseIssueTitle}>Raise an Issue</Text>
            <Text style={styles.raiseIssueSubtitle}>Report a service or maintenance issue</Text>
          </View>

          <View style={styles.raiseIssueArrowWrapper}>
            <Ionicons name="arrow-forward" size={18} color="#94A3B8" />
          </View>
        </TouchableOpacity>

        {/* 3.D Recent Service Activity */}
        <View style={styles.recentActivitySection}>
          <View style={styles.recentActivityHeaderRow}>
            <View style={styles.recentActivityTitleGroup}>
              <Ionicons name="time-outline" size={17} color={colors.text.primary} style={styles.recentActivityClockIcon} />
              <Text style={styles.recentActivityTitle}>Recent Service Activity</Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/(customer)/tickets')}
              style={styles.viewAllActionBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="View All Service Tickets"
            >
              <Text style={styles.viewAllActionText}>View All</Text>
              <Ionicons name="arrow-forward" size={13} color={colors.gold[600]} style={{ marginLeft: 3 }} />
            </TouchableOpacity>
          </View>

          {activeTicket ? (
            <TouchableOpacity
              style={styles.recentTicketCard}
              activeOpacity={0.75}
              onPress={() => router.push(`/(customer)/tickets/${activeTicket.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Ticket #${activeTicket.ticketNumber}: ${activeTicket.categoryLabel || activeTicket.category}`}
            >
              {/* Tool / Wrench Badge */}
              <View style={styles.recentTicketIconBadge}>
                <Ionicons name="construct-outline" size={20} color={colors.navy[800]} />
              </View>

              {/* Ticket Information Column */}
              <View style={styles.recentTicketInfoCol}>
                <Text style={styles.recentTicketTitle} numberOfLines={1}>
                  {activeTicket.categoryLabel || activeTicket.category || 'Solar Service Request'}
                </Text>
                <Text style={styles.recentTicketMeta} numberOfLines={1}>
                  Ticket #{activeTicket.ticketNumber} · Updated {formatRelativeTime(activeTicket.updatedAt)}
                </Text>
              </View>

              {/* Status Pill */}
              <StatusPill status={activeTicket.status} size="sm" showDot={false} />
            </TouchableOpacity>
          ) : (
            <View style={styles.noRecentTicketsCard}>
              <Text style={styles.noRecentTicketsText}>No recent service requests found</Text>
            </View>
          )}
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 40,
    backgroundColor: colors.background,
  },

  /* 1 & 2. Immersive Continuous Hero Section */
  heroSection: {
    width: '100%',
    position: 'relative',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    aspectRatio: 456 / 270,
    minHeight: 200,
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

  /* 3. Dashboard Body */
  dashboardBody: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },

  /* 3.A System Overview Card */
  systemOverviewCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    marginTop: -26,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#EDF0F3',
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
  systemOverviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  systemOverviewTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[900],
    marginLeft: 8,
    letterSpacing: -0.2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconWrapper: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 3,
    letterSpacing: -0.2,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '400',
    color: colors.text.secondary,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#F0F2F5',
    alignSelf: 'center',
  },

  /* 3.B Ticket Summary Cards */
  ticketSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 16,
    gap: 12,
  },
  activeTicketsCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EB',
    borderRadius: 18,
    minHeight: 68,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FCE7C6',
    ...Platform.select({
      ios: {
        shadowColor: '#B57914',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
      default: {
        boxShadow: '0 2px 6px rgba(181, 121, 20, 0.04)',
      },
    }),
  },
  activeTicketIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FDECC8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  resolvedTicketsCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF3',
    borderRadius: 18,
    minHeight: 68,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D1FADF',
    ...Platform.select({
      ios: {
        shadowColor: '#12B76A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
      default: {
        boxShadow: '0 2px 6px rgba(18, 183, 106, 0.04)',
      },
    }),
  },
  resolvedTicketIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#D1FADF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  ticketSummaryTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  ticketSummaryLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.primary,
    letterSpacing: -0.1,
  },
  ticketSummaryCount: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginTop: 1,
  },
  ticketSummaryChevron: {
    marginLeft: 2,
    opacity: 0.8,
  },

  /* 3.C Raise an Issue CTA */
  raiseIssueActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#001735',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 0,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#002554',
    ...Platform.select({
      ios: {
        shadowColor: '#001126',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {
        boxShadow: '0 4px 12px rgba(0, 17, 38, 0.16)',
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

  /* 3.D Recent Service Activity */
  recentActivitySection: {
    marginBottom: 24,
  },
  recentActivityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  recentActivityTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentActivityClockIcon: {
    marginRight: 8,
  },
  recentActivityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#172033',
    letterSpacing: -0.2,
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
  recentTicketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E4E7EC',
    ...Platform.select({
      ios: {
        shadowColor: '#172033',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  recentTicketIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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
    marginBottom: 3,
  },
  recentTicketMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#667085',
    letterSpacing: -0.1,
  },
  noRecentTicketsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E4E7EC',
  },
  noRecentTicketsText: {
    fontSize: 13,
    color: '#667085',
    fontWeight: '500',
  },
});
