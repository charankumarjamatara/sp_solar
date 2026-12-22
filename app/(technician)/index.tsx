import React, { useCallback, useMemo } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { FieldHomeTemplate, HomeActivityRowConfig } from '../../components/field';
import { ErrorView } from '../../components/ui/ErrorState';
import { LoadingView } from '../../components/ui/LoadingState';
import {
  useTechnicianDashboard,
  useTechnicianJobs,
  useTechnicianReports,
} from '../../hooks/useTechnician';
import {
  formatDateTime,
  getTechnicianAvailabilityMeta,
  getTicketStatusLabel,
  getTicketStatusTheme,
} from '../../utils/formatters';

interface TimestampedActivity extends HomeActivityRowConfig {
  timestampMs: number;
}

export default function TechnicianDashboardScreen() {
  const router = useRouter();
  const {
    summary,
    isLoading,
    isRefreshing,
    error,
    refresh: refreshSummary,
  } = useTechnicianDashboard();
  const { jobs, refresh: refreshJobs } = useTechnicianJobs();
  const { reports, refresh: refreshReports } = useTechnicianReports();

  const handleRefreshAll = useCallback(
    async (showIndicator = true) => {
      await Promise.all([
        refreshSummary(showIndicator),
        refreshJobs(false),
        refreshReports(false),
      ]);
    },
    [refreshSummary, refreshJobs, refreshReports]
  );

  useFocusEffect(
    useCallback(() => {
      handleRefreshAll(false);
    }, [handleRefreshAll])
  );

  const activities = useMemo<HomeActivityRowConfig[]>(() => {
    if (!summary) return [];

    const customerByTicketId = new Map<string, string>();
    jobs.forEach((job) => {
      if (job.id && job.customerName) {
        customerByTicketId.set(job.id, job.customerName);
      }
    });

    const jobItems: TimestampedActivity[] = summary.recentActivity.map((act) => {
      const prefix = `#${act.ticketNumber} · `;
      const jobTitle = act.title.startsWith(prefix)
        ? act.title.slice(prefix.length)
        : act.title;
      const statusLabel = getTicketStatusLabel(act.status);
      const statusTheme = getTicketStatusTheme(act.status);
      const customerName = customerByTicketId.get(act.ticketId);
      const contextLabel = customerName
        ? `${customerName} · #${act.ticketNumber}`
        : `#${act.ticketNumber}`;

      return {
        id: act.id,
        title: jobTitle,
        meta: `${contextLabel} · ${formatDateTime(act.timestamp)}`,
        statusLabel,
        statusBg: statusTheme.bg,
        statusText: statusTheme.text,
        statusBorder: statusTheme.border,
        timestampMs: new Date(act.timestamp).getTime() || 0,
        onPress: () =>
          router.push({
            pathname: '/(technician)/jobs/[id]',
            params: { id: act.ticketId, from: 'home' },
          } as any),
      };
    });

    const reportItems: TimestampedActivity[] = reports.map((report) => {
      const ts = report.submittedAt || report.date;
      const jobWord = report.totalJobsCompleted === 1 ? 'job' : 'jobs';

      return {
        id: `tech_report_${report.id}`,
        title: 'Daily Report Submitted',
        meta: `${report.totalJobsCompleted} ${jobWord} completed · ${formatDateTime(ts)}`,
        statusLabel: 'Submitted',
        statusBg: '#ECFDF3',
        statusText: '#027A48',
        statusBorder: '#A6F4C5',
        timestampMs: new Date(ts).getTime() || 0,
        onPress: () =>
          router.push({
            pathname: '/(technician)/reports/[id]',
            params: { id: report.id, from: 'home' },
          } as any),
      };
    });

    return [...jobItems, ...reportItems]
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, 4);
  }, [summary, jobs, reports, router]);

  if (isLoading && !summary) {
    return <LoadingView message="Loading your dashboard..." color="navy" />;
  }

  if (error && !summary) {
    return (
      <ErrorView
        message={error || 'Unable to load technician dashboard.'}
        onRetry={() => handleRefreshAll(false)}
      />
    );
  }

  if (!summary) return null;

  const { technician } = summary;
  const availMeta = getTechnicianAvailabilityMeta(technician.availability);

  return (
    <FieldHomeTemplate
      portalSubtitle="Field Service & Maintenance"
      personName={technician.name}
      statusLabel={availMeta.label}
      statusBg={availMeta.bg}
      statusText={availMeta.text}
      statusBorder={availMeta.border}
      statusDot={availMeta.dot}
      overviewTitle="Work Overview"
      overviewMetrics={[
        { label: 'Assigned Jobs', value: summary.totalAssigned },
        { label: 'In Progress', value: summary.inProgressCount },
        { label: 'Completed', value: summary.completedCount },
      ]}
      primaryAction={{
        title: 'View My Jobs',
        subtitle: 'Inspect assigned jobs and updates',
        onPress: () => router.push('/(technician)/jobs' as any),
      }}
      activityTitle="Recent Activity"
      activities={activities}
      emptyActivityText="No recent job activity or daily reports yet."
      onViewAllPress={() => router.push('/(technician)/jobs' as any)}
      isRefreshing={isRefreshing}
      onRefresh={() => handleRefreshAll(true)}
    />
  );
}
