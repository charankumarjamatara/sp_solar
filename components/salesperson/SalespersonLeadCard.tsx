import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { AdminTokenPill } from '../admin/AdminTokenPill';
import { CustomerLead } from '../../types/admin';
import {
  formatCapacity,
  formatDate,
  getLeadStatusMeta,
} from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export interface SalespersonLeadCardProps {
  lead: CustomerLead;
  onPress: () => void;
}

export const SalespersonLeadCard: React.FC<SalespersonLeadCardProps> = ({
  lead,
  onPress,
}) => {
  const statusMeta = getLeadStatusMeta(lead.status);
  const unreadCount =
    lead.adminFeedback?.filter((f) => !f.isRead).length || 0;

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      {/* Top Row: Lead ID + Unread Admin Feedback Badge + Status */}
      <View style={styles.topRow}>
        <View style={styles.leftBadges}>
          <Text style={styles.leadNumber}>{lead.leadNumber}</Text>
          {unreadCount > 0 ? (
            <View style={styles.feedbackAlertPill}>
              <Ionicons name="chatbubble-ellipses" size={10} color={colors.navy[900]} />
              <Text style={styles.feedbackAlertText}>
                {unreadCount} Admin Note
              </Text>
            </View>
          ) : null}
        </View>
        <AdminTokenPill token={statusMeta} size="sm" />
      </View>

      {/* Customer Name & Requirement */}
      <Text style={styles.customerName} numberOfLines={1}>
        {lead.customerName}
      </Text>
      <Text style={styles.inquiryType} numberOfLines={1}>
        {lead.inquiryType || lead.propertyType} · {formatCapacity(lead.estimatedCapacityKw)}
      </Text>

      {/* Contact & Location */}
      <View style={styles.metaList}>
        <View style={styles.metaRow}>
          <Ionicons
            name="call-outline"
            size={13}
            color={colors.text.secondary}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText}>{lead.phoneNumber}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.text.secondary}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText} numberOfLines={1}>
            {lead.address}, {lead.city}
          </Text>
        </View>
      </View>

      {/* Footer: Submitted Date & Last Follow-up */}
      <View style={styles.footerRow}>
        <View style={styles.datesCol}>
          <Text style={styles.dateText}>
            Submitted {formatDate(lead.createdAt)}
          </Text>
          <Text style={styles.followUpText}>
            {lead.lastFollowUpAt
              ? `Last follow-up ${formatDate(lead.lastFollowUpAt)}`
              : lead.nextFollowUpDate
                ? `Next follow-up ${formatDate(lead.nextFollowUpDate)}`
                : 'No follow-up logged yet'}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Details</Text>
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
  leadNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
  },
  feedbackAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gold[200],
    borderWidth: 1,
    borderColor: colors.gold[400],
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  feedbackAlertText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.navy[900],
  },
  customerName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text.primary,
  },
  inquiryType: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 2,
    marginBottom: spacing.xs + 2,
  },
  metaList: {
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
  datesCol: {
    flex: 1,
    marginRight: spacing.xs,
  },
  dateText: {
    fontSize: 11,
    color: colors.text.muted,
    fontWeight: '500',
  },
  followUpText: {
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: '600',
    marginTop: 1,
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
