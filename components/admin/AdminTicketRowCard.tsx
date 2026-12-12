import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { StatusPill } from '../ui/StatusPill';
import { AdminTokenPill } from './AdminTokenPill';
import { AdminTicket } from '../../types/admin';
import {
  formatRelativeTime,
  getTicketCategoryLabel,
  getTicketPriorityMeta,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export interface AdminTicketRowCardProps {
  ticket: AdminTicket;
  onPress: () => void;
}

export const AdminTicketRowCard: React.FC<AdminTicketRowCardProps> = ({
  ticket,
  onPress,
}) => {
  const priorityMeta = getTicketPriorityMeta(ticket.priority);
  const categoryLabel =
    ticket.categoryLabel || getTicketCategoryLabel(ticket.category);

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      {/* Top Row: Ticket # + Priority + Status */}
      <View style={styles.topRow}>
        <View style={styles.leftBadges}>
          <Text style={styles.ticketNumber}>#{ticket.ticketNumber}</Text>
          <AdminTokenPill token={priorityMeta} size="sm" />
        </View>
        <StatusPill status={ticket.status} size="sm" />
      </View>

      {/* Title & Description */}
      <Text style={styles.title} numberOfLines={1}>
        {categoryLabel}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {ticket.description}
      </Text>

      {/* Customer & Location Row */}
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons
            name="business-outline"
            size={13}
            color={colors.text.secondary}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText} numberOfLines={1}>
            {ticket.customerName}
            {ticket.customerCity ? ` · ${ticket.customerCity}` : ''}
          </Text>
        </View>
      </View>

      {/* Footer: Technician assignment & timestamp */}
      <View style={styles.footerRow}>
        {ticket.technician ? (
          <View style={styles.assignedChip}>
            <Ionicons name="person" size={11} color={colors.navy[800]} />
            <Text style={styles.assignedText} numberOfLines={1}>
              {ticket.technician.name}
            </Text>
          </View>
        ) : (
          <View style={styles.unassignedChip}>
            <Ionicons name="alert-circle-outline" size={12} color="#B54708" />
            <Text style={styles.unassignedText}>Needs Assignment</Text>
          </View>
        )}

        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatRelativeTime(ticket.updatedAt)}</Text>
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
  title: {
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
  metaRow: {
    marginBottom: spacing.xs + 2,
  },
  metaItem: {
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
  assignedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[50],
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: borderRadius.small,
    gap: 5,
    maxWidth: '60%',
  },
  assignedText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  unassignedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.feedback.warningBg,
    borderWidth: 1,
    borderColor: colors.feedback.warningBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.small,
    gap: 4,
  },
  unassignedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B54708',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeText: {
    fontSize: 11,
    color: colors.text.muted,
  },
});
