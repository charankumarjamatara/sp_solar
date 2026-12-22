import React, { useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { FieldHomeTemplate } from '../../components/field';
import { ErrorView } from '../../components/ui/ErrorState';
import { LoadingView } from '../../components/ui/LoadingState';
import { colors } from '../../constants/colors';
import { useSalespersonDashboard } from '../../hooks/useSalesperson';
import { formatDateTime, getLeadStatusMeta } from '../../utils/formatters';

export default function SalespersonDashboardScreen() {
  const router = useRouter();
  const { summary, isLoading, isRefreshing, error, refresh } =
    useSalespersonDashboard();

  useFocusEffect(
    useCallback(() => {
      refresh(false);
    }, [refresh])
  );

  if (isLoading && !summary) {
    return <LoadingView message="Loading your sales dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message={error || 'Unable to load sales dashboard.'}
        onRetry={() => refresh(false)}
      />
    );
  }

  if (!summary) return null;

  const { salesperson } = summary;
  const accountStatusMeta =
    salesperson.accountStatus === 'ON_LEAVE'
      ? {
          label: 'On Leave',
          bg: colors.feedback.warningBg,
          text: '#B54708',
          border: colors.feedback.warningBorder,
          dot: colors.feedback.warning,
        }
      : salesperson.accountStatus === 'INACTIVE'
        ? {
            label: 'Inactive',
            bg: colors.surfaceSubtle,
            text: colors.text.secondary,
            border: colors.border.default,
            dot: colors.text.muted,
          }
        : {
            label: 'Active',
            bg: colors.feedback.successBg,
            text: '#027A48',
            border: colors.feedback.successBorder,
            dot: colors.feedback.success,
          };

  const activities = summary.recentActivity.slice(0, 4).map((act) => {
    const prefix = `${act.leadNumber} · `;
    const leadName = act.title.startsWith(prefix)
      ? act.title.slice(prefix.length)
      : act.title;
    const statusMeta = getLeadStatusMeta(act.status);

    return {
      id: act.id,
      title: leadName,
      meta: `${act.leadNumber} · ${formatDateTime(act.timestamp)}`,
      statusLabel: statusMeta.label,
      statusBg: statusMeta.bg,
      statusText: statusMeta.text,
      statusBorder: statusMeta.border,
      onPress: () =>
        router.push({
          pathname: '/(salesperson)/leads/[id]',
          params: { id: act.leadId, from: 'home' },
        } as any),
    };
  });

  return (
    <FieldHomeTemplate
      portalSubtitle="Sales & Customer Acquisition"
      personName={salesperson.name}
      statusLabel={accountStatusMeta.label}
      statusBg={accountStatusMeta.bg}
      statusText={accountStatusMeta.text}
      statusBorder={accountStatusMeta.border}
      statusDot={accountStatusMeta.dot}
      overviewTitle="Sales Overview"
      overviewMetrics={[
        { label: 'Total Leads', value: summary.totalLeads },
        { label: 'Active Follow-ups', value: summary.followUpLeadsCount },
        { label: 'Converted Leads', value: summary.convertedLeadsCount },
      ]}
      primaryAction={{
        title: 'Add New Lead',
        subtitle: 'Register a new solar customer inquiry',
        onPress: () => router.push('/(salesperson)/add-lead' as any),
      }}
      activityTitle="Recent Activity"
      activities={activities}
      emptyActivityText="No lead activity yet. Tap Add New Lead to get started."
      onViewAllPress={() => router.push('/(salesperson)/leads' as any)}
      isRefreshing={isRefreshing}
      onRefresh={() => refresh(true)}
    />
  );
}
