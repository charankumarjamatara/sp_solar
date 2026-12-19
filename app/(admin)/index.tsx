import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  OperationalActivityItem,
  OperationalDirectoryCard,
  OperationalIdentityHeader,
  OperationalOverviewCard,
  OperationalSectionHeader,
  OperationalSummaryCard,
} from '../../components/common/OperationalDashboard';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { ErrorView } from '../../components/ui/ErrorState';
import { LoadingView } from '../../components/ui/LoadingState';
import { colors } from '../../constants/colors';
import { opLayout, opTypography } from '../../constants/operationalTheme';
import { useAuth } from '../../hooks/useAuth';
import { adminService } from '../../services/admin/adminService';
import { AdminDashboardSummary } from '../../types/admin';
import { formatRelativeTime } from '../../utils/formatters';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { adminUser } = useAuth();

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadSummary = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const data = await adminService.getDashboardSummary();
      setSummary(data);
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
      .getDashboardSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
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
        .getDashboardSummary()
        .then(setSummary)
        .catch(() => {});
    }, [])
  );

  if (isLoading && !summary) {
    return <LoadingView message="Loading dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message="Unable to load operations summary."
        onRetry={() => loadSummary(false)}
      />
    );
  }

  if (!summary) return null;

  return (
    <ScreenWrapper
      scrollable
      onRefresh={() => loadSummary(true)}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
    >
      {/* 1. Compact Header */}
      <OperationalIdentityHeader
        name={adminUser?.name || 'Operations Admin'}
        subtitle={`Operations Admin · ${adminUser?.department || 'Field Service'}`}
        avatarUrl={adminUser?.avatarUrl}
      />

      {/* 2. Operational Overview (non-ticket workforce & pipeline pulse) */}
      <OperationalOverviewCard
        title="Operations Overview"
        rightLabel={summary.dailySummary.dateLabel}
        metrics={[
          {
            label: 'Techs Ready',
            value: `${summary.availableTechnicians}/${summary.totalTechnicians}`,
          },
          {
            label: 'Site Visits',
            value: summary.dailySummary.activeSiteVisits,
          },
          {
            label: 'Open Leads',
            value: summary.activePipelineLeads,
          },
          {
            label: 'On-Time',
            value: `${summary.dailySummary.slaCompliancePct}%`,
          },
        ]}
      />

      {/* 3. Service Ticket Summary */}
      <OperationalSectionHeader title="Service Tickets" />

      <View style={styles.gridRow}>
        <OperationalSummaryCard
          label="All Tickets"
          value={summary.totalTickets}
          tone="neutral"
          onPress={() =>
            router.push({
              pathname: '/(admin)/tickets',
              params: { status: 'ALL' },
            } as any)
          }
        />
        <OperationalSummaryCard
          label="Raised"
          value={summary.raisedTicketsCount}
          tone="amber"
          onPress={() =>
            router.push({
              pathname: '/(admin)/tickets',
              params: { status: 'RAISED' },
            } as any)
          }
        />
        <OperationalSummaryCard
          label="Assigned"
          value={summary.assignedTicketsCount}
          tone="info"
          onPress={() =>
            router.push({
              pathname: '/(admin)/tickets',
              params: { status: 'ASSIGNED' },
            } as any)
          }
        />
        <OperationalSummaryCard
          label="Completed"
          value={summary.resolvedTickets}
          tone="mint"
          onPress={() =>
            router.push({
              pathname: '/(admin)/tickets',
              params: { status: 'COMPLETED' },
            } as any)
          }
        />
      </View>

      {/* 4. Single Dedicated Customers Container */}
      <OperationalDirectoryCard
        title="Customers"
        description="View and manage customers"
        count={summary.totalCustomers}
        icon="people-outline"
        onPress={() => router.push('/(admin)/customers' as any)}
      />

      {/* 5. Concise Recent Activity */}
      <OperationalSectionHeader title="Recent Activity" />

      {summary.recentActivity.length > 0 ? (
        summary.recentActivity.slice(0, 4).map((act) => (
          <OperationalActivityItem
            key={act.id}
            title={act.title}
            meta={`${act.subtitle} · ${formatRelativeTime(act.timestamp)}`}
            onPress={() => router.push(act.targetRoute as any)}
          />
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No recent service or lead activity</Text>
        </View>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
    backgroundColor: colors.background,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: opLayout.gridGap,
    marginBottom: opLayout.sectionGap,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 18,
    paddingHorizontal: opLayout.screenPadding,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  emptyText: {
    ...opTypography.body,
    color: colors.text.secondary,
  },
});
