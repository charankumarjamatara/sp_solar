import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppAvatar } from '../ui/AppAvatar';
import { colors } from '../../constants/colors';
import {
  opCardShadow,
  opLayout,
  opTypography,
} from '../../constants/operationalTheme';

/**
 * Shared Operational Dashboard & Screen UI Kit (Admin, Technician, Salesperson)
 *
 * Iteration 3 Unified Design System:
 * - Same visual language as the Customer portal (#F7F8FA background, white cards,
 *   #E4E7EC borders, navy #001735 + gold #DDA746 accents, Roboto/System typography)
 * - Reduced SVG/decorative icons: pure typographic KPIs, subtle dot indicators instead
 *   of heavy icon containers, clean single-surface activity rows
 * - Consistent spacing & typography across all three operational portals
 */

export interface OperationalIdentityHeaderProps {
  name: string;
  subtitle: string;
  avatarUrl?: string;
  rightBadge?: React.ReactNode;
}

export const OperationalIdentityHeader: React.FC<OperationalIdentityHeaderProps> = ({
  name,
  subtitle,
  avatarUrl,
  rightBadge,
}) => {
  return (
    <View style={styles.identityCard}>
      <AppAvatar name={name} url={avatarUrl} size={40} variant="navy" />
      <View style={styles.identityTextCol}>
        <Text style={styles.identityName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.identitySubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {rightBadge ? <View style={styles.identityRight}>{rightBadge}</View> : null}
    </View>
  );
};

export interface OverviewMetricItem {
  label: string;
  value: string | number;
  icon?: keyof typeof Ionicons.glyphMap;
}

export interface OperationalOverviewCardProps {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  metrics: OverviewMetricItem[];
  rightLabel?: string;
}

export const OperationalOverviewCard: React.FC<OperationalOverviewCardProps> = ({
  title,
  metrics,
  rightLabel,
}) => {
  return (
    <View style={styles.overviewCard}>
      <View style={styles.overviewHeaderRow}>
        <Text style={styles.overviewTitle} numberOfLines={1}>
          {title}
        </Text>
        {rightLabel ? (
          <Text style={styles.overviewRightLabel} numberOfLines={1}>
            {rightLabel}
          </Text>
        ) : null}
      </View>

      <View style={styles.overviewMetricsRow}>
        {metrics.map((metric, index) => (
          <React.Fragment key={metric.label}>
            {index > 0 ? <View style={styles.overviewDivider} /> : null}
            <View style={styles.overviewMetricCol}>
              <Text style={styles.overviewMetricValue} numberOfLines={1}>
                {metric.value}
              </Text>
              <Text style={styles.overviewMetricLabel} numberOfLines={1}>
                {metric.label}
              </Text>
            </View>
          </React.Fragment>
        ))}
      </View>
    </View>
  );
};

export type SummaryCardTone = 'amber' | 'mint' | 'info' | 'neutral';

const TONE_STYLES: Record<
  SummaryCardTone,
  {
    bg: string;
    border: string;
    dotColor: string;
  }
> = {
  amber: {
    bg: '#FFFDF7',
    border: '#F7E2B8',
    dotColor: '#DDA746',
  },
  mint: {
    bg: '#F7FEF9',
    border: '#C9F2D9',
    dotColor: '#16A34A',
  },
  info: {
    bg: '#F6FAFF',
    border: '#CFE3FC',
    dotColor: '#2563EB',
  },
  neutral: {
    bg: '#FFFFFF',
    border: '#E4E7EC',
    dotColor: '#001735',
  },
};

export interface OperationalSummaryCardProps {
  label: string;
  value: string | number;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: SummaryCardTone;
  onPress?: () => void;
}

export const OperationalSummaryCard: React.FC<OperationalSummaryCardProps> = ({
  label,
  value,
  tone = 'neutral',
  onPress,
}) => {
  const palette = TONE_STYLES[tone];

  return (
    <TouchableOpacity
      style={[
        styles.summaryCard,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          ...opCardShadow,
        },
      ]}
      activeOpacity={0.75}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={styles.summaryTopRow}>
        <View style={[styles.summaryDot, { backgroundColor: palette.dotColor }]} />
        <Text style={styles.summaryLabel} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <Text style={styles.summaryCount}>{value}</Text>
    </TouchableOpacity>
  );
};

export interface OperationalDirectoryCardProps {
  title: string;
  description: string;
  count?: number;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export const OperationalDirectoryCard: React.FC<OperationalDirectoryCardProps> = ({
  title,
  description,
  count,
  icon,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.directoryCard}
      activeOpacity={0.75}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${description}${typeof count === 'number' ? `, ${count}` : ''}`}
    >
      <View style={styles.directoryIconBadge}>
        <Ionicons name={icon} size={18} color={colors.navy[800]} />
      </View>

      <View style={styles.directoryTextCol}>
        <Text style={styles.directoryTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.directoryDesc} numberOfLines={1}>
          {description}
        </Text>
      </View>

      <View style={styles.directoryRight}>
        {typeof count === 'number' ? (
          <View style={styles.directoryCountBadge}>
            <Text style={styles.directoryCountText}>{count}</Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={16} color={colors.navy[800]} />
      </View>
    </TouchableOpacity>
  );
};

export interface OperationalSectionHeaderProps {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const OperationalSectionHeader: React.FC<OperationalSectionHeaderProps> = ({
  title,
  actionLabel,
  onActionPress,
}) => {
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionTitle} numberOfLines={1}>
        {title}
      </Text>

      {actionLabel && onActionPress ? (
        <TouchableOpacity
          onPress={onActionPress}
          style={styles.sectionActionBtn}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export interface OperationalActivityItemProps {
  title: string;
  meta: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconBg?: string;
  iconColor?: string;
  rightElement?: React.ReactNode;
  onPress: () => void;
}

export const OperationalActivityItem: React.FC<OperationalActivityItemProps> = ({
  title,
  meta,
  rightElement,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.activityCard}
      activeOpacity={0.75}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.activityInfoCol}>
        <Text style={styles.activityTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.activityMeta} numberOfLines={1}>
          {meta}
        </Text>
      </View>

      {rightElement ? <View style={styles.activityRight}>{rightElement}</View> : null}
    </TouchableOpacity>
  );
};

export interface OperationalAlertBannerProps {
  message: string;
  actionText?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export const OperationalAlertBanner: React.FC<OperationalAlertBannerProps> = ({
  message,
  actionText = 'Review',
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.alertBannerCard}
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.alertDot} />
      <Text style={styles.alertBannerText} numberOfLines={1}>
        {message}
      </Text>
      <Text style={styles.alertActionText}>{actionText}</Text>
    </TouchableOpacity>
  );
};

export interface OperationalSubHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onBack: () => void;
  rightContent?: React.ReactNode;
}

export const OperationalSubHeader: React.FC<OperationalSubHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  onBack,
  rightContent,
}) => {
  return (
    <View style={styles.subHeader}>
      <TouchableOpacity
        style={styles.subHeaderBackBtn}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="arrow-back" size={18} color={colors.navy[800]} />
      </TouchableOpacity>

      <View style={styles.subHeaderTextCol}>
        {eyebrow ? (
          <Text style={styles.subHeaderEyebrow} numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        <Text style={styles.subHeaderTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subHeaderSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightContent ? <View style={styles.subHeaderRight}>{rightContent}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 11,
    paddingHorizontal: opLayout.cardPadding,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...opCardShadow,
  },
  identityTextCol: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },
  identityName: {
    ...opTypography.cardTitle,
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[900],
    letterSpacing: -0.2,
  },
  identitySubtitle: {
    ...opTypography.caption,
    marginTop: 1,
  },
  identityRight: {
    alignItems: 'flex-end',
  },
  overviewCard: {
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 14,
    paddingHorizontal: opLayout.cardPadding,
    marginBottom: opLayout.sectionGap,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...opCardShadow,
  },
  overviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  overviewTitle: {
    ...opTypography.sectionTitle,
    color: colors.navy[900],
  },
  overviewRightLabel: {
    ...opTypography.caption,
  },
  overviewMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overviewMetricCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  overviewMetricValue: {
    ...opTypography.metricValue,
    marginBottom: 2,
  },
  overviewMetricLabel: {
    ...opTypography.metricLabel,
    textAlign: 'center',
  },
  overviewDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#F0F2F5',
    alignSelf: 'center',
  },
  summaryCard: {
    width: '48%',
    minWidth: 144,
    flexGrow: 1,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  summaryLabel: {
    ...opTypography.caption,
    fontSize: 12,
    color: colors.text.secondary,
    flex: 1,
  },
  summaryCount: {
    fontFamily: opTypography.metricValue.fontFamily,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.2,
  },
  directoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 12,
    paddingHorizontal: opLayout.cardPadding,
    marginBottom: opLayout.sectionGap,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...opCardShadow,
  },
  directoryIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  directoryTextCol: {
    flex: 1,
    marginRight: 8,
  },
  directoryTitle: {
    ...opTypography.cardTitle,
    color: colors.navy[900],
  },
  directoryDesc: {
    ...opTypography.caption,
    marginTop: 1,
  },
  directoryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  directoryCountBadge: {
    minWidth: 26,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F2F4F7',
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directoryCountText: {
    fontFamily: opTypography.caption.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy[800],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    ...opTypography.sectionTitle,
    color: colors.text.primary,
    flex: 1,
  },
  sectionActionBtn: {
    paddingVertical: 2,
    paddingLeft: 8,
  },
  sectionActionText: {
    ...opTypography.caption,
    fontWeight: '600',
    color: colors.gold[700],
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: opLayout.cardRadius,
    paddingVertical: 12,
    paddingHorizontal: opLayout.cardPadding,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...opCardShadow,
  },
  activityInfoCol: {
    flex: 1,
    marginRight: 10,
  },
  activityTitle: {
    ...opTypography.cardTitle,
    fontSize: 13.5,
    color: colors.text.primary,
  },
  activityMeta: {
    ...opTypography.caption,
    fontWeight: '400',
    marginTop: 2,
  },
  activityRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  alertBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: opLayout.cardRadius,
    paddingVertical: 11,
    paddingHorizontal: opLayout.cardPadding,
    marginBottom: opLayout.sectionGap,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  alertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D97706',
    marginRight: 10,
  },
  alertBannerText: {
    flex: 1,
    ...opTypography.body,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[900],
    marginRight: 8,
  },
  alertActionText: {
    ...opTypography.caption,
    fontWeight: '600',
    color: '#B57914',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: opLayout.screenPadding,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
    gap: 10,
  },
  subHeaderBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeaderTextCol: {
    flex: 1,
  },
  subHeaderEyebrow: {
    ...opTypography.caption,
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  subHeaderTitle: {
    ...opTypography.sectionTitle,
    color: colors.navy[800],
  },
  subHeaderSubtitle: {
    ...opTypography.caption,
    fontWeight: '400',
    marginTop: 1,
  },
  subHeaderRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
});
