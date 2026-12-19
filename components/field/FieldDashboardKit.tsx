import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppAvatar } from '../ui/AppAvatar';
import { colors } from '../../constants/colors';
import { borderRadius } from '../../constants/theme';
import {
  fieldCardShadow,
  fieldLayout,
  fieldTypography,
} from '../../constants/fieldTheme';

export interface FieldIdentityCardProps {
  name: string;
  roleLabel: string;
  avatarUrl?: string;
  statusLabel: string;
  statusBg: string;
  statusText: string;
  statusBorder: string;
  statusDot: string;
}

export const FieldIdentityCard: React.FC<FieldIdentityCardProps> = ({
  name,
  roleLabel,
  avatarUrl,
  statusLabel,
  statusBg,
  statusText,
  statusBorder,
  statusDot,
}) => {
  return (
    <View style={styles.identityCard}>
      <AppAvatar name={name} url={avatarUrl} size={44} variant="navy" />
      <View style={styles.identityTextCol}>
        <Text style={styles.identityName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.identityRole} numberOfLines={1}>
          {roleLabel}
        </Text>
      </View>
      <View
        style={[
          styles.statusPill,
          { backgroundColor: statusBg, borderColor: statusBorder },
        ]}
      >
        <View style={[styles.statusDot, { backgroundColor: statusDot }]} />
        <Text style={[styles.statusLabel, { color: statusText }]} numberOfLines={1}>
          {statusLabel}
        </Text>
      </View>
    </View>
  );
};

export interface FieldOverviewMetric {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
}

export interface FieldOverviewCardProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  metrics: FieldOverviewMetric[];
  rightLabel?: string;
}

/**
 * Customer-aligned Overview Card:
 * 3 metrics render as a single 3-column strip (matching Customer's System Overview).
 * 4 metrics render as a balanced 2x2 grid so labels never clip at 360px width.
 */
export const FieldOverviewCard: React.FC<FieldOverviewCardProps> = ({
  title,
  icon,
  metrics,
  rightLabel,
}) => {
  const isFourGrid = metrics.length === 4;

  return (
    <View style={styles.overviewCard}>
      <View style={styles.overviewHeaderRow}>
        <View style={styles.overviewTitleGroup}>
          <Ionicons name={icon} size={17} color={colors.navy[900]} />
          <Text style={styles.overviewTitle} numberOfLines={1}>
            {title}
          </Text>
        </View>
        {rightLabel ? (
          <Text style={styles.overviewRightLabel} numberOfLines={1}>
            {rightLabel}
          </Text>
        ) : null}
      </View>

      {isFourGrid ? (
        <View style={styles.fourGridWrap}>
          {[0, 2].map((rowStart) => (
            <React.Fragment key={rowStart}>
              {rowStart > 0 ? <View style={styles.gridHorizontalDivider} /> : null}
              <View style={styles.metricsRow}>
                {metrics.slice(rowStart, rowStart + 2).map((metric, idx) => (
                  <React.Fragment key={metric.label}>
                    {idx > 0 ? <View style={styles.metricVerticalDivider} /> : null}
                    <View style={styles.metricColumn}>
                      <View style={styles.metricIconWrapper}>
                        <Ionicons name={metric.icon} size={17} color={colors.gold[500]} />
                      </View>
                      <Text style={styles.metricValue} numberOfLines={1}>
                        {metric.value}
                      </Text>
                      <Text style={styles.metricLabel} numberOfLines={1}>
                        {metric.label}
                      </Text>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </React.Fragment>
          ))}
        </View>
      ) : (
        <View style={styles.metricsRow}>
          {metrics.map((metric, index) => (
            <React.Fragment key={metric.label}>
              {index > 0 ? <View style={styles.metricVerticalDivider} /> : null}
              <View style={styles.metricColumn}>
                <View style={styles.metricIconWrapper}>
                  <Ionicons name={metric.icon} size={18} color={colors.gold[500]} />
                </View>
                <Text style={styles.metricValue} numberOfLines={1}>
                  {metric.value}
                </Text>
                <Text style={styles.metricLabel} numberOfLines={1}>
                  {metric.label}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>
      )}
    </View>
  );
};

export interface FieldPipelineStage {
  key: string;
  label: string;
  count: number;
  color: string;
  hint?: string;
  onPress: () => void;
}

export interface FieldPipelineCardProps {
  stages: FieldPipelineStage[];
  totalCount: number;
}

/**
 * Clean pipeline breakdown card that shows distribution & stage navigation
 * without duplicating the big numeric metric boxes from the Overview card.
 */
export const FieldPipelineCard: React.FC<FieldPipelineCardProps> = ({
  stages,
  totalCount,
}) => {
  const safeTotal = Math.max(
    totalCount,
    stages.reduce((acc, s) => acc + s.count, 0),
    1
  );

  return (
    <View style={styles.pipelineCard}>
      {/* Segmented horizontal progress bar */}
      <View style={styles.pipelineTrack}>
        {stages.map((stage) => {
          const flexWeight = stage.count > 0 ? stage.count : 0;
          if (flexWeight === 0) return null;
          return (
            <View
              key={stage.key}
              style={[
                styles.pipelineSegment,
                {
                  flex: flexWeight,
                  backgroundColor: stage.color,
                },
              ]}
            />
          );
        })}
        {stages.every((s) => s.count === 0) ? (
          <View style={[styles.pipelineSegment, { flex: 1, backgroundColor: colors.border.default }]} />
        ) : null}
      </View>

      {/* Tappable stage rows */}
      <View style={styles.pipelineRows}>
        {stages.map((stage, idx) => {
          const pct = Math.round((stage.count / safeTotal) * 100);
          return (
            <TouchableOpacity
              key={stage.key}
              style={[
                styles.pipelineRow,
                idx < stages.length - 1 && styles.pipelineRowBorder,
              ]}
              activeOpacity={0.7}
              onPress={stage.onPress}
              accessibilityRole="button"
              accessibilityLabel={`${stage.label}: ${pct}%`}
            >
              <View style={styles.pipelineLeft}>
                <View style={[styles.stageDot, { backgroundColor: stage.color }]} />
                <Text style={styles.stageLabel} numberOfLines={1}>
                  {stage.label}
                </Text>
              </View>

              <View style={styles.pipelineRight}>
                <View style={styles.miniBarTrack}>
                  <View
                    style={[
                      styles.miniBarFill,
                      {
                        width: `${Math.max(pct, stage.count > 0 ? 12 : 0)}%`,
                        backgroundColor: stage.color,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.stageHint} numberOfLines={1}>
                  {stage.hint || `${pct}%`}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={colors.text.muted} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export interface FieldSectionHeaderProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const FieldSectionHeader: React.FC<FieldSectionHeaderProps> = ({
  title,
  icon,
  actionLabel,
  onActionPress,
}) => {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={styles.sectionTitleGroup}>
        <Ionicons
          name={icon}
          size={17}
          color={colors.text.primary}
          style={{ marginRight: 7 }}
        />
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {actionLabel && onActionPress ? (
        <TouchableOpacity
          onPress={onActionPress}
          style={styles.viewAllBtn}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Text style={styles.viewAllText}>{actionLabel}</Text>
          <Ionicons
            name="arrow-forward"
            size={13}
            color={colors.gold[600]}
            style={{ marginLeft: 3 }}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export interface FieldActivityItemProps {
  title: string;
  meta: string;
  icon: keyof typeof Ionicons.glyphMap;
  rightBadge: React.ReactNode;
  onPress: () => void;
}

export const FieldActivityItem: React.FC<FieldActivityItemProps> = ({
  title,
  meta,
  icon,
  rightBadge,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.activityCard}
      activeOpacity={0.75}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.activityIconBadge}>
        <Ionicons name={icon} size={19} color={colors.navy[800]} />
      </View>

      <View style={styles.activityInfoCol}>
        <Text style={styles.activityTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.activityMeta} numberOfLines={1}>
          {meta}
        </Text>
      </View>

      <View style={styles.activityRight}>{rightBadge}</View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: fieldLayout.cardRadius,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
  },
  identityTextCol: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  identityName: {
    ...fieldTypography.cardTitle,
    fontSize: 16,
    color: colors.navy[900],
  },
  identityRole: {
    ...fieldTypography.caption,
    fontWeight: '400',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* Overview Card (Customer System Overview style) */
  overviewCard: {
    backgroundColor: colors.surface,
    borderRadius: fieldLayout.overviewRadius,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: fieldLayout.sectionGap,
    borderWidth: 1,
    borderColor: '#EDF0F3',
    ...fieldCardShadow,
  },
  overviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  overviewTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  overviewTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.navy[900],
    marginLeft: 8,
    letterSpacing: -0.2,
  },
  overviewRightLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.gold[700],
  },
  fourGridWrap: {
    gap: 12,
  },
  gridHorizontalDivider: {
    height: 1,
    backgroundColor: '#F0F2F5',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  metricIconWrapper: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  metricValue: {
    fontSize: 17.5,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '400',
    color: colors.text.secondary,
    textAlign: 'center',
  },
  metricVerticalDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#F0F2F5',
    alignSelf: 'center',
  },

  /* Pipeline Card */
  pipelineCard: {
    backgroundColor: colors.surface,
    borderRadius: fieldLayout.cardRadius,
    padding: 14,
    marginBottom: fieldLayout.sectionGap,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
  },
  pipelineTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSubtle,
    gap: 2,
    marginBottom: 12,
  },
  pipelineSegment: {
    height: '100%',
    borderRadius: 3,
  },
  pipelineRows: {},
  pipelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  pipelineRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  pipelineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  stageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 9,
  },
  stageLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.text.primary,
  },
  pipelineRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniBarTrack: {
    width: 56,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceSubtle,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  stageHint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.text.secondary,
    minWidth: 36,
    textAlign: 'right',
  },

  /* Section Header */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionTitle: {
    ...fieldTypography.sectionTitle,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 4,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold[600],
  },

  /* Activity Item (Customer Recent Service Activity style) */
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: fieldLayout.cardRadius,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...fieldCardShadow,
  },
  activityIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityInfoCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 10,
  },
  activityTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.1,
    marginBottom: 2,
  },
  activityMeta: {
    fontSize: 11.5,
    fontWeight: '400',
    color: colors.text.secondary,
  },
  activityRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
