import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { StatusPill } from '../ui/StatusPill';
import { AdminTicket } from '../../types/admin';
import {
  formatDate,
  formatRelativeTime,
  getTicketCategoryLabel,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export interface TechnicianJobCardProps {
  job: AdminTicket;
  onPress: () => void;
}

/**
 * Clean Technician Job Card aligned with the Customer portal and
 * redesigned Technician home page: single status pill, readable wrapped
 * issue title, customer + location, and relevant update/date footer.
 */
export const TechnicianJobCard: React.FC<TechnicianJobCardProps> = ({
  job,
  onPress,
}) => {
  const issueTitle = job.categoryLabel || getTicketCategoryLabel(job.category);
  const location = job.customerCity || job.installationName;
  const latestUpdate = job.updates?.[job.updates.length - 1];

  const dateOrUpdateText = latestUpdate
    ? `${latestUpdate.title} · ${formatRelativeTime(latestUpdate.timestamp)}`
    : job.assignedAt
      ? `Assigned ${formatDate(job.assignedAt)}`
      : `Created ${formatDate(job.createdAt)}`;

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      {/* 1. Ticket ID & Single Status Label */}
      <View style={styles.topRow}>
        <View style={styles.ticketIdRow}>
          <Text style={styles.idPrefix}>#</Text>
          <Text style={styles.idNumber}>{job.ticketNumber}</Text>
        </View>

        <StatusPill status={job.status} size="sm" showDot={false} />
      </View>

      {/* 2. Issue Title (wraps cleanly on narrow screens) */}
      <Text style={styles.issueTitle} numberOfLines={2}>
        {issueTitle}
      </Text>

      {/* 3. Customer Name & Location */}
      <Text style={styles.customerMeta} numberOfLines={2}>
        {job.customerName}
        {location ? ` · ${location}` : ''}
      </Text>

      {/* 4. Footer: Relevant Update / Date & Navigation Cue */}
      <View style={styles.footerRow}>
        <Text style={styles.updateText} numberOfLines={1}>
          {dateOrUpdateText}
        </Text>

        <View style={styles.viewDetailsRow}>
          <Text style={styles.actionText}>View Details</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.navy[800]} />
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm + 2,
    borderRadius: borderRadius.large,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
    gap: 8,
  },
  ticketIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  idPrefix: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold[700],
  },
  idNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
    marginLeft: 1,
    letterSpacing: 0.2,
  },
  issueTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  customerMeta: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    gap: 8,
  },
  updateText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '400',
    color: colors.text.secondary,
  },
  viewDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy[800],
  },
});
