import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard } from '../ui/AppCard';
import { CustomerLead } from '../../types/admin';
import { formatDate, getLeadStatusMeta } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';

export interface SalespersonLeadCardProps {
  lead: CustomerLead;
  onPress: () => void;
}

const CLOSED_OR_CONVERTED_STATUSES = ['CONVERTED', 'LOST', 'REJECTED'];

/**
 * Minimal, readable Salesperson Lead Card aligned with TechnicianJobCard and
 * the SP Solar Customer portal: Lead ID, single status pill, customer name,
 * phone number, location, and next follow-up date when applicable.
 */
export const SalespersonLeadCard: React.FC<SalespersonLeadCardProps> = ({
  lead,
  onPress,
}) => {
  const statusMeta = getLeadStatusMeta(lead.status);
  const location = [lead.address, lead.city].filter(Boolean).join(', ');
  const showNextFollowUp = Boolean(
    lead.nextFollowUpDate && !CLOSED_OR_CONVERTED_STATUSES.includes(lead.status)
  );

  return (
    <AppCard onPress={onPress} style={styles.card} variant="elevated">
      {/* 1. Lead ID & Single Status Label */}
      <View style={styles.topRow}>
        <View style={styles.leadIdRow}>
          <Text style={styles.idPrefix}>#</Text>
          <Text style={styles.leadNumber}>{lead.leadNumber}</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: statusMeta.bg,
              borderColor: statusMeta.border,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: statusMeta.text }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      {/* 2. Customer Name */}
      <Text style={styles.customerName} numberOfLines={2}>
        {lead.customerName}
      </Text>

      {/* 3. Phone Number & Location (if available) */}
      {lead.phoneNumber ? (
        <Text style={styles.phoneText} numberOfLines={1}>
          {lead.phoneNumber}
        </Text>
      ) : null}

      {location ? (
        <Text style={styles.locationText} numberOfLines={2}>
          {location}
        </Text>
      ) : null}

      {/* 4. Footer: Next Follow-Up (when applicable) & Navigation Cue */}
      <View style={styles.footerRow}>
        <Text style={styles.followUpText} numberOfLines={1}>
          {showNextFollowUp
            ? `Next follow-up: ${formatDate(lead.nextFollowUpDate!)}`
            : ''}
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
  leadIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  idPrefix: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold[700],
  },
  leadNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navy[800],
    marginLeft: 1,
    letterSpacing: 0.2,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  customerName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  phoneText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: 2,
  },
  locationText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '400',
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
  followUpText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '500',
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
