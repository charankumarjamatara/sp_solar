import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TicketStatus } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

export interface TechnicianTimelineDates {
  raisedAt?: string;
  inProgressAt?: string;
  resolvedAt?: string;
}

export interface TechnicianJobTimelineProps {
  currentStatus: TicketStatus;
  dates: TechnicianTimelineDates;
}

interface StageConfig {
  key: 'RAISED' | 'IN_PROGRESS' | 'AWAITING_REVIEW';
  title: string;
  defaultDescription: string;
}

const STAGES: StageConfig[] = [
  {
    key: 'RAISED',
    title: 'Issue Raised',
    defaultDescription: 'Service ticket logged and queued for dispatch.',
  },
  {
    key: 'IN_PROGRESS',
    title: 'Work In Progress',
    defaultDescription: 'On-site inspection and repairs underway.',
  },
  {
    key: 'AWAITING_REVIEW',
    title: 'Awaiting Admin Review',
    defaultDescription: 'Work submitted by technician; awaiting Operations Admin review.',
  },
];

/**
 * Operational 3-stage job progress timeline for the Technician portal.
 */
export const TechnicianJobTimeline: React.FC<TechnicianJobTimelineProps> = ({
  currentStatus,
  dates,
}) => {
  const getStageState = (
    stageKey: StageConfig['key']
  ): 'COMPLETED' | 'CURRENT' | 'PENDING' => {
    switch (stageKey) {
      case 'RAISED':
        return 'COMPLETED';

      case 'IN_PROGRESS':
        if (
          currentStatus === 'AWAITING_ADMIN_REVIEW' ||
          currentStatus === 'RESOLVED' ||
          currentStatus === 'CLOSED'
        ) {
          return 'COMPLETED';
        }
        return 'CURRENT';

      case 'AWAITING_REVIEW':
        if (currentStatus === 'RESOLVED' || currentStatus === 'CLOSED') {
          return 'COMPLETED';
        }
        if (currentStatus === 'AWAITING_ADMIN_REVIEW') {
          return 'CURRENT';
        }
        return 'PENDING';
    }
  };

  const getStageTimestamp = (stageKey: StageConfig['key']): string | undefined => {
    switch (stageKey) {
      case 'RAISED':
        return dates.raisedAt;
      case 'IN_PROGRESS':
        if (currentStatus === 'RAISED' || currentStatus === 'ASSIGNED') {
          return undefined;
        }
        return dates.inProgressAt;
      case 'AWAITING_REVIEW':
        if (
          currentStatus === 'AWAITING_ADMIN_REVIEW' ||
          currentStatus === 'RESOLVED' ||
          currentStatus === 'CLOSED'
        ) {
          return dates.resolvedAt;
        }
        return undefined;
    }
  };

  const getStageDescription = (
    stage: StageConfig,
    state: 'COMPLETED' | 'CURRENT' | 'PENDING'
  ): string => {
    if (stage.key === 'IN_PROGRESS') {
      if (currentStatus === 'ASSIGNED' || currentStatus === 'RAISED') {
        return 'Assigned for site inspection; ready to begin repair work.';
      }
      if (state === 'COMPLETED') {
        return 'On-site inspection and repair work completed.';
      }
      return stage.defaultDescription;
    }
    if (stage.key === 'AWAITING_REVIEW') {
      if (state === 'PENDING') {
        return 'Pending repair report submission for Admin review.';
      }
      if (state === 'COMPLETED') {
        return 'Reviewed and confirmed by Operations Admin.';
      }
      return stage.defaultDescription;
    }
    return stage.defaultDescription;
  };

  return (
    <View style={styles.container}>
      {STAGES.map((stage, index) => {
        const state = getStageState(stage.key);
        const isCompleted = state === 'COMPLETED';
        const isCurrent = state === 'CURRENT';
        const isPending = state === 'PENDING';
        const isLast = index === STAGES.length - 1;
        const timestamp = getStageTimestamp(stage.key);
        const description = getStageDescription(stage, state);

        return (
          <View key={stage.key} style={styles.stageRow}>
            <View style={styles.indicatorCol}>
              <View
                style={[
                  styles.nodeCircle,
                  isCompleted && styles.nodeCompleted,
                  isCurrent && styles.nodeCurrent,
                  isPending && styles.nodePending,
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={13} color={colors.white} />
                ) : isCurrent ? (
                  <View style={styles.nodeCurrentInner} />
                ) : (
                  <View style={styles.nodePendingDot} />
                )}
              </View>

              {!isLast ? (
                <View
                  style={[
                    styles.connectorLine,
                    isCompleted
                      ? styles.connectorCompleted
                      : styles.connectorPending,
                  ]}
                />
              ) : null}
            </View>

            <View style={[styles.infoCol, !isLast && styles.infoColSpacing]}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.stageTitle,
                    isPending && styles.stageTitlePending,
                  ]}
                >
                  {stage.title}
                </Text>

                {isCurrent ? (
                  <View style={styles.activePill}>
                    <View style={styles.activePillDot} />
                    <Text style={styles.activePillText}>Active</Text>
                  </View>
                ) : null}
                {isCompleted ? (
                  <Text style={styles.completedTag}>Done</Text>
                ) : null}
              </View>

              {timestamp ? (
                <Text style={styles.stageTimestamp}>
                  {formatDateTime(timestamp)}
                </Text>
              ) : null}

              <Text
                style={[
                  styles.stageDescription,
                  isPending && styles.stageDescriptionPending,
                ]}
              >
                {description}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xs,
  },
  stageRow: {
    flexDirection: 'row',
  },
  indicatorCol: {
    alignItems: 'center',
    width: 28,
  },
  nodeCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    zIndex: 2,
  },
  nodeCompleted: {
    backgroundColor: colors.feedback.success,
    borderColor: colors.feedback.success,
  },
  nodeCurrent: {
    backgroundColor: colors.white,
    borderColor: colors.gold[500],
  },
  nodeCurrentInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.gold[500],
  },
  nodePending: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border.default,
  },
  nodePendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border.strong,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    marginVertical: 2,
  },
  connectorCompleted: {
    backgroundColor: colors.feedback.success,
  },
  connectorPending: {
    backgroundColor: colors.border.default,
  },
  infoCol: {
    flex: 1,
    paddingLeft: spacing.sm,
  },
  infoColSpacing: {
    paddingBottom: spacing.md + 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  stageTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  stageTitlePending: {
    color: colors.text.muted,
    fontWeight: '500',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold[100],
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  activePillDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.gold[700],
  },
  activePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold[700],
  },
  completedTag: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.feedback.success,
  },
  stageTimestamp: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 1,
    marginBottom: 2,
  },
  stageDescription: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 16.5,
  },
  stageDescriptionPending: {
    color: colors.text.muted,
  },
});
