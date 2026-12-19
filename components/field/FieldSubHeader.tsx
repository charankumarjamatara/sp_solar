import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { spacing } from '../../constants/theme';
import { fieldTypography } from '../../constants/fieldTheme';

export interface FieldSubHeaderProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  onBack: () => void;
  rightContent?: React.ReactNode;
}

/**
 * Detail & form subheader matching the Customer portal's TicketDetailsScreen headerBar.
 */
export const FieldSubHeader: React.FC<FieldSubHeaderProps> = ({
  title,
  eyebrow,
  subtitle,
  onBack,
  rightContent,
}) => {
  return (
    <View style={styles.headerBar}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backCircleBtn}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={20} color={colors.navy[800]} />
        </TouchableOpacity>

        <View style={styles.titleCol}>
          {eyebrow ? (
            <Text style={styles.eyebrow} numberOfLines={1}>
              {eyebrow}
            </Text>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightContent ? <View style={styles.rightCol}>{rightContent}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerBar: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs + 2,
    paddingBottom: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
    marginRight: spacing.sm,
  },
  titleCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
    letterSpacing: 0.2,
  },
  title: {
    ...fieldTypography.cardTitle,
    fontSize: 16,
    color: colors.navy[800],
    marginTop: 1,
  },
  subtitle: {
    fontSize: 11.5,
    color: colors.text.secondary,
    marginTop: 1,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
