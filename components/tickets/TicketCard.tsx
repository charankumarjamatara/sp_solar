import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { CustomerInitialAvatar } from '../customer/CustomerInitialAvatar';
import { useAuth } from '../../hooks/useAuth';
import { Ticket, TicketStatus } from '../../types';
import { formatDate, formatRelativeTime, getTicketCategoryLabel } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, spacing, shadows } from '../../constants/theme';

export interface TicketCardProps {
  ticket: Ticket;
  customerName?: string;
  onPress: () => void;
}

const getCardStatusStyle = (
  status: TicketStatus
): { label: string; bg: string; border: string; text: string; dot: string } => {
  switch (status) {
    case 'RAISED':
      return {
        label: 'RAISED',
        bg: '#EFF8FF',
        border: '#B2DDFF',
        text: '#175CD3',
        dot: '#2563EB',
      };
    case 'ASSIGNED':
      return {
        label: 'ASSIGNED',
        bg: '#EFF8FF',
        border: '#B2DDFF',
        text: '#175CD3',
        dot: '#2563EB',
      };
    case 'IN_PROGRESS':
      return {
        label: 'IN PROGRESS',
        bg: '#FEFDF0',
        border: '#F9DBAF',
        text: '#B54708',
        dot: '#DDA746',
      };
    case 'AWAITING_ADMIN_REVIEW':
      return {
        label: 'UNDER REVIEW',
        bg: '#FEFDF0',
        border: '#F9DBAF',
        text: '#B54708',
        dot: '#DDA746',
      };
    case 'RESOLVED':
      return {
        label: 'RESOLVED',
        bg: '#ECFDF3',
        border: '#A6F4C5',
        text: '#027A48',
        dot: '#16A34A',
      };
    case 'CLOSED':
      return {
        label: 'CLOSED',
        bg: '#F2F4F7',
        border: '#D0D5DD',
        text: '#475467',
        dot: '#667085',
      };
    default:
      return {
        label: String(status).replace(/_/g, ' '),
        bg: '#F2F4F7',
        border: '#D0D5DD',
        text: '#475467',
        dot: '#667085',
      };
  }
};

export const TicketCard: React.FC<TicketCardProps> = ({
  ticket,
  customerName,
  onPress,
}) => {
  const { customer } = useAuth();
  const resolvedCustomerName = customerName ?? customer?.name;
  const categoryLabel =
    getTicketCategoryLabel(ticket.category) || ticket.categoryLabel || ticket.category;
  const statusStyle = getCardStatusStyle(ticket.status);

  const isCompleted = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
  const timeText = isCompleted
    ? `Completed · ${formatRelativeTime(ticket.resolvedAt || ticket.closedAt || ticket.updatedAt)}`
    : ticket.status === 'RAISED'
      ? `Raised ${formatRelativeTime(ticket.createdAt)}`
      : `${statusStyle.label === 'IN PROGRESS' ? 'In Progress' : statusStyle.label === 'ASSIGNED' ? 'Assigned' : 'Updated'} · ${formatRelativeTime(ticket.updatedAt || ticket.createdAt)}`;

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      <View style={styles.rowContainer}>
        {/* Customer Initials Avatar */}
        <CustomerInitialAvatar
          name={resolvedCustomerName}
          size={38}
          style={styles.avatar}
        />

        {/* Main Content */}
        <View style={styles.contentColumn}>
          <View style={styles.titleRow}>
            <Text style={styles.issueTitle} numberOfLines={2}>
              {categoryLabel}
            </Text>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: statusStyle.bg,
                  borderColor: statusStyle.border,
                },
              ]}
            >
              <View style={[styles.statusDot, { backgroundColor: statusStyle.dot }]} />
              <Text style={[styles.statusText, { color: statusStyle.text }]}>
                {statusStyle.label}
              </Text>
            </View>
          </View>

          <Text style={styles.metaText} numberOfLines={1}>
            Ticket #{ticket.ticketNumber || ticket.id.slice(0, 8)} ·{' '}
            {ticket.updatedAt ? timeText : formatDate(ticket.createdAt)}
          </Text>

          {ticket.description ? (
            <Text style={styles.descriptionText} numberOfLines={2}>
              {ticket.description}
            </Text>
          ) : null}
        </View>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.text.muted}
          style={styles.chevronIcon}
        />
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm + 2,
    borderRadius: borderRadius.large,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatar: {
    marginRight: 12,
    marginTop: 2,
  },
  contentColumn: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 3,
  },
  issueTitle: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    color: colors.text.primary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 5,
  },
  descriptionText: {
    fontSize: 12.5,
    lineHeight: 17.5,
    color: '#475467',
  },
  chevronIcon: {
    marginLeft: 6,
    marginTop: 4,
    flexShrink: 0,
  },
});
