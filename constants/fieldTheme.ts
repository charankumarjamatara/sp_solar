import { Platform, ViewStyle } from 'react-native';
import { colors } from './colors';
import { borderRadius, layout, shadows, spacing, typography } from './theme';

/**
 * Unified Design System Tokens for Technician & Salesperson Portals.
 *
 * Strictly derived from the approved SP Solar Solutions Customer Portal
 * (`constants/colors.ts` and `constants/theme.ts`) so all three user-facing
 * mobile portals share one consistent visual language.
 */
export const fieldLayout = {
  screenPadding: spacing.md, // 16
  sectionGap: spacing.md + 2, // 18
  cardPadding: spacing.md, // 16
  cardRadius: borderRadius.large, // 16
  overviewRadius: borderRadius.extraLarge, // 20
  inputRadius: borderRadius.medium, // 12
  pillRadius: borderRadius.pill, // 999
  buttonHeight: 46,
  minTouchTarget: layout.minTouchTarget, // 44
  headerHeight: 52,
} as const;

export const fieldTypography = {
  pageTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '700' as const,
    fontFamily: typography.heading.fontFamily,
    letterSpacing: -0.3,
    color: colors.navy[800],
  },
  pageSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '400' as const,
    fontFamily: typography.body.fontFamily,
    color: colors.text.secondary,
  },
  sectionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700' as const,
    fontFamily: typography.sectionHeading.fontFamily,
    letterSpacing: -0.2,
    color: colors.text.primary,
  },
  cardTitle: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700' as const,
    fontFamily: typography.sectionHeading.fontFamily,
    letterSpacing: -0.1,
    color: colors.navy[800],
  },
  metricValue: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '700' as const,
    fontFamily: typography.heading.fontFamily,
    letterSpacing: -0.2,
    color: colors.text.primary,
  },
  metricLabel: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '400' as const,
    fontFamily: typography.caption.fontFamily,
    color: colors.text.secondary,
  },
  body: {
    fontSize: 13.5,
    lineHeight: 19.5,
    fontWeight: '400' as const,
    fontFamily: typography.body.fontFamily,
    color: colors.text.primary,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
    fontFamily: typography.label.fontFamily,
    color: colors.navy[800],
  },
  caption: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500' as const,
    fontFamily: typography.caption.fontFamily,
    color: colors.text.secondary,
  },
  buttonLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    fontFamily: typography.button.fontFamily,
    letterSpacing: 0.2,
  },
} as const;

export const fieldCardShadow: ViewStyle = Platform.select({
  ios: {
    ...shadows.sm,
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0 2px 8px rgba(0, 23, 53, 0.04)',
  },
}) as ViewStyle;

export const fieldCardSurface: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: fieldLayout.cardRadius,
  padding: fieldLayout.cardPadding,
  borderWidth: 1,
  borderColor: colors.border.default,
  ...fieldCardShadow,
};
