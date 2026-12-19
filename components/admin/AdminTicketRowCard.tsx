import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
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
import {
  opCardShadow,
  opLayout,
  opTypography,
} from '../../constants/operationalTheme';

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
      <View style={styles.topRow}>
        <View style={styles.leftBadges}>
          <Text style={styles.ticketNumber}>#{ticket.ticketNumber}</Text>
          <AdminTokenPill token={priorityMeta} size="sm" />
        </View>
        <StatusPill status={ticket.status} size="sm" />
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {categoryLabel}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {ticket.description}
      </Text>

      <Text style={styles.metaText} numberOfLines={1}>
        {ticket.customerName}
        {ticket.customerCity ? ` · ${ticket.customerCity}` : ''}
      </Text>

      <View style={styles.footerRow}>
        {ticket.technician ? (
          <View style={styles.assignedChip}>
            <Text style={styles.assignedText} numberOfLines={1}>
              {ticket.technician.name}
            </Text>
          </View>
        ) : (
          <View style={styles.unassignedChip}>
            <Text style={styles.unassignedText}>Needs Assignment</Text>
          </View>
        )}

        <Text style={styles.timeText}>{formatRelativeTime(ticket.updatedAt)}</Text>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
    borderRadius: opLayout.cardRadius,
    padding: opLayout.cardPadding,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.white,
    ...opCardShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  leftBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ticketNumber: {
    ...opTypography.cardTitle,
    fontSize: 13.5,
    color: colors.navy[800],
  },
  title: {
    ...opTypography.cardTitle,
    marginBottom: 3,
  },
  description: {
    ...opTypography.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text.secondary,
    marginBottom: 8,
  },
  metaText: {
    ...opTypography.caption,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  assignedChip: {
    backgroundColor: colors.navy[50],
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    maxWidth: '64%',
  },
  assignedText: {
    ...opTypography.caption,
    fontWeight: '600',
    color: colors.navy[800],
  },
  unassignedChip: {
    backgroundColor: colors.feedback.warningBg,
    borderWidth: 1,
    borderColor: colors.feedback.warningBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  unassignedText: {
    ...opTypography.caption,
    fontSize: 11,
    fontWeight: '600',
    color: '#B54708',
  },
  timeText: {
    ...opTypography.caption,
    fontSize: 11,
    color: colors.text.muted,
  },
});
