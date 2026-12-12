import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { StatusPill } from '../ui/StatusPill';
import { AdminTokenPill } from '../admin/AdminTokenPill';
import { AdminTicket } from '../../types/admin';
import {
  formatDate,
  getTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export interface TechnicianJobCardProps {
  job: AdminTicket;
  onPress: () => void;
}

export const TechnicianJobCard: React.FC<TechnicianJobCardProps> = ({
  job,
  onPress,
}) => {
  const priorityMeta = getTicketPriorityMeta(job.priority);
  const categoryLabel = job.categoryLabel || getTicketCategoryLabel(job.category);
  const isNewUnacknowledged = job.status === 'ASSIGNED' && !job.acknowledgedAt;

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      {/* Top Row: Ticket ID, Priority & Status */}
      <View style={styles.topRow}>
        <View style={styles.leftBadges}>
          <Text style={styles.ticketNumber}>#{job.ticketNumber}</Text>
          <AdminTokenPill token={priorityMeta} size="sm" />
        </View>
        <StatusPill status={job.status} size="sm" />
      </View>

      {/* Category & Issue Description */}
      <Text style={styles.categoryTitle} numberOfLines={1}>
        {categoryLabel}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {job.description}
      </Text>

      {/* Customer & Location */}
      <View style={styles.metaSection}>
        <View style={styles.metaRow}>
          <Ionicons
            name="person-outline"
            size={13}
            color={colors.text.secondary}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText} numberOfLines={1}>
            {job.customerName}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.text.secondary}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText} numberOfLines={1}>
            {job.customerCity || job.installationName || 'Service Site'}
          </Text>
        </View>
      </View>

      {/* Footer: Assignment Date & Action Cue */}
      <View style={styles.footerRow}>
        <View style={styles.footerLeft}>
          <Ionicons
            name="calendar-outline"
            size={12}
            color={colors.text.muted}
            style={{ marginRight: 4 }}
          />
          <Text style={styles.assignedDateText}>
            Assigned {formatDate(job.assignedAt || job.createdAt)}
          </Text>
          {isNewUnacknowledged ? (
            <View style={styles.newPill}>
              <Text style={styles.newPillText}>NEW</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Open Job</Text>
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
  },
  leftBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ticketNumber: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: 0.2,
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 3,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.secondary,
    marginBottom: spacing.xs + 2,
  },
  metaSection: {
    gap: 3,
    marginBottom: spacing.xs + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    marginRight: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.secondary,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.xs,
  },
  assignedDateText: {
    fontSize: 11,
    color: colors.text.muted,
    fontWeight: '500',
  },
  newPill: {
    marginLeft: 6,
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[400],
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.pill,
  },
  newPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.gold[900],
  },
  actionRow: {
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
