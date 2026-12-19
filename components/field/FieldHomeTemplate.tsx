import React from 'react';
import {
  Image,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ScreenWrapper } from '../common/ScreenWrapper';
import { BRAND } from '../../constants/brand';
import { colors } from '../../constants/colors';
import { spacing } from '../../constants/theme';

export interface HomeOverviewMetric {
  label: string;
  value: string | number;
}

export interface HomePrimaryActionConfig {
  title: string;
  subtitle: string;
  onPress: () => void;
}

export interface HomeActivityRowConfig {
  id: string;
  title: string;
  meta: string;
  statusLabel: string;
  statusBg: string;
  statusText: string;
  statusBorder: string;
  onPress: () => void;
}

export interface FieldHomeTemplateProps {
  portalSubtitle: string;
  personName: string;
  statusLabel: string;
  statusBg: string;
  statusText: string;
  statusBorder: string;
  statusDot: string;
  overviewTitle: string;
  overviewMetrics: [HomeOverviewMetric, HomeOverviewMetric, HomeOverviewMetric];
  primaryAction: HomePrimaryActionConfig;
  activityTitle: string;
  activities: HomeActivityRowConfig[];
  emptyActivityText: string;
  onViewAllPress: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
}

/**
 * Shared Home Dashboard Template exclusively for Technician & Salesperson Home screens.
 * Matches the Customer portal's light background, typography, spacing, and SP Solar palette
 * with pure text-led UI (zero decorative SVGs or icon containers).
 */
export const FieldHomeTemplate: React.FC<FieldHomeTemplateProps> = ({
  portalSubtitle,
  personName,
  statusLabel,
  statusBg,
  statusText,
  statusBorder,
  statusDot,
  overviewTitle,
  overviewMetrics,
  primaryAction,
  activityTitle,
  activities,
  emptyActivityText,
  onViewAllPress,
  isRefreshing,
  onRefresh,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === 'web' ? 14 : 10) + 4;

  return (
    <ScreenWrapper
      scrollable
      disableContentPadding
      edges={['left', 'right']}
      onRefresh={onRefresh}
      isRefreshing={isRefreshing}
      contentContainerStyle={styles.scrollContent}
      statusBarStyle="dark"
    >
      <RNStatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <StatusBar style="dark" />

      {/* 1. Brand Header & Welcome Greeting */}
      <View style={[styles.headerSection, { paddingTop: topInset }]}>
        <View style={styles.brandHeaderRow}>
          <View style={styles.brandLeftGroup}>
            <View style={styles.logoWrapper}>
              <Image
                source={require('../../assets/brand/logo-circular.png')}
                style={styles.brandLogo}
                resizeMode="contain"
                accessible
                accessibilityLabel="SP Solar Solutions circular logo"
              />
            </View>

            <View style={styles.brandTextColumn}>
              <Text style={styles.brandTitle} numberOfLines={1}>
                {BRAND.name}
              </Text>
              <Text style={styles.brandTagline} numberOfLines={1}>
                {portalSubtitle}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusChip,
              { backgroundColor: statusBg, borderColor: statusBorder },
            ]}
            accessibilityLabel={`Status: ${statusLabel}`}
          >
            <View style={[styles.statusDot, { backgroundColor: statusDot }]} />
            <Text style={[styles.statusChipText, { color: statusText }]} numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.welcomeHeading}>
          Welcome, {personName}
        </Text>
      </View>

      {/* 2. Dashboard Body */}
      <View style={styles.dashboardBody}>
        {/* A. Overview White Card */}
        <View style={styles.overviewCard}>
          <Text style={styles.overviewTitle}>{overviewTitle}</Text>

          <View style={styles.metricsRow}>
            {overviewMetrics.map((metric, idx) => (
              <React.Fragment key={metric.label}>
                {idx > 0 ? <View style={styles.metricDivider} /> : null}
                <View style={styles.metricColumn}>
                  <Text style={styles.metricValue} numberOfLines={1}>
                    {metric.value}
                  </Text>
                  <Text style={styles.metricLabel} numberOfLines={2}>
                    {metric.label}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* B. Text-Led Navy Primary Action Card */}
        <TouchableOpacity
          style={styles.primaryActionCard}
          activeOpacity={0.85}
          onPress={primaryAction.onPress}
          accessibilityRole="button"
          accessibilityLabel={`${primaryAction.title}: ${primaryAction.subtitle}`}
        >
          <View style={styles.primaryActionAccent} />
          <View style={styles.primaryActionTextCol}>
            <Text style={styles.primaryActionTitle}>{primaryAction.title}</Text>
            <Text style={styles.primaryActionSubtitle}>{primaryAction.subtitle}</Text>
          </View>
        </TouchableOpacity>

        {/* C. Recent Activity */}
        <View style={styles.recentSection}>
          <View style={styles.recentHeaderRow}>
            <Text style={styles.recentTitle}>{activityTitle}</Text>

            <TouchableOpacity
              onPress={onViewAllPress}
              style={styles.viewAllBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`View All ${activityTitle}`}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {activities.length > 0 ? (
            <View style={styles.activityList}>
              {activities.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.activityCard}
                  activeOpacity={0.75}
                  onPress={item.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}, ${item.statusLabel}`}
                >
                  <View style={styles.activityInfoCol}>
                    <Text style={styles.activityTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.activityMeta} numberOfLines={2}>
                      {item.meta}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.activityStatusPill,
                      {
                        backgroundColor: item.statusBg,
                        borderColor: item.statusBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.activityStatusText, { color: item.statusText }]}
                      numberOfLines={1}
                    >
                      {item.statusLabel}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>{emptyActivityText}</Text>
            </View>
          )}
        </View>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
    backgroundColor: colors.background,
    flexGrow: 1,
  },

  /* 1. Header & Welcome */
  headerSection: {
    paddingHorizontal: spacing.md,
    paddingBottom: 14,
    backgroundColor: colors.background,
  },
  brandHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  logoWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: colors.navy[900],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold[500],
    flexShrink: 0,
  },
  brandLogo: {
    width: 36,
    height: 36,
  },
  brandTextColumn: {
    marginLeft: spacing.sm,
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.text.secondary,
    marginTop: 1,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  welcomeHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.3,
    marginTop: 16,
  },

  /* 2. Dashboard Body */
  dashboardBody: {
    paddingHorizontal: spacing.md,
  },

  /* A. Overview White Card */
  overviewCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border.default,
    marginBottom: 14,
    ...Platform.select({
      ios: {
        shadowColor: colors.navy[800],
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: '0 2px 8px rgba(0, 23, 53, 0.05)',
      },
    }),
  },
  overviewTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.2,
    marginBottom: 16,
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
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.text.secondary,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#EDF0F4',
    alignSelf: 'center',
  },

  /* B. Text-Led Navy Primary Action Card */
  primaryActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[800],
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#002554',
    ...Platform.select({
      ios: {
        shadowColor: colors.navy[900],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {
        boxShadow: '0 4px 12px rgba(0, 17, 38, 0.14)',
      },
    }),
  },
  primaryActionAccent: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
    backgroundColor: colors.gold[500],
    marginRight: 14,
  },
  primaryActionTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  primaryActionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  primaryActionSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#CBD5E1',
    lineHeight: 17,
  },

  /* C. Recent Activity Section */
  recentSection: {
    marginBottom: 8,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  recentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.2,
  },
  viewAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold[500],
    letterSpacing: -0.1,
  },
  activityList: {
    gap: 10,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: colors.text.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1.5,
      },
      default: {
        boxShadow: '0 2px 6px rgba(23, 32, 51, 0.04)',
      },
    }),
  },
  activityInfoCol: {
    flex: 1,
    minWidth: 0,
  },
  activityTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.1,
    marginBottom: 3,
  },
  activityMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.secondary,
    lineHeight: 16.5,
  },
  activityStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  activityStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  emptyText: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
