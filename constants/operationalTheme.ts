import { Platform, ViewStyle } from 'react-native';
import { colors } from './colors';

/**
 * Operational UI design tokens shared exclusively across the
 * Admin, Technician, and Salesperson portals.
 *
 * Uses the exact same official color palette and system font stack
 * as the Customer portal without altering Customer-specific tokens.
 */
const opFontFamilies = Platform.select({
  ios: {
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
  },
  android: {
    regular: 'Roboto',
    medium: 'Roboto',
    semiBold: 'Roboto',
    bold: 'Roboto',
  },
  default: {
    regular: 'sans-serif',
    medium: 'sans-serif',
    semiBold: 'sans-serif',
    bold: 'sans-serif',
  },
}) || {
  regular: 'sans-serif',
  medium: 'sans-serif',
  semiBold: 'sans-serif',
  bold: 'sans-serif',
};

export const opLayout = {
  screenPadding: 16,
  sectionGap: 18,
  cardPadding: 14,
  cardRadius: 16,
  inputRadius: 12,
  pillRadius: 999,
  gridGap: 10,
  buttonHeight: 44,
  headerHeight: 52,
} as const;

export const opTypography = {
  pageTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700' as const,
    fontFamily: opFontFamilies.bold,
    letterSpacing: -0.3,
    color: colors.text.primary,
  },
  pageSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '400' as const,
    fontFamily: opFontFamilies.regular,
    color: colors.text.secondary,
  },
  sectionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    fontFamily: opFontFamilies.semiBold,
    letterSpacing: -0.1,
    color: colors.text.primary,
  },
  cardTitle: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '600' as const,
    fontFamily: opFontFamilies.semiBold,
    color: colors.text.primary,
  },
  metricValue: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700' as const,
    fontFamily: opFontFamilies.bold,
    letterSpacing: -0.2,
    color: colors.text.primary,
  },
  metricLabel: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '500' as const,
    fontFamily: opFontFamilies.medium,
    color: colors.text.secondary,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: opFontFamilies.regular,
    fontWeight: '400' as const,
    color: colors.text.primary,
  },
  caption: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500' as const,
    fontFamily: opFontFamilies.medium,
    color: colors.text.secondary,
  },
  buttonLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600' as const,
    fontFamily: opFontFamilies.semiBold,
  },
} as const;

export const opCardShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#001735',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0 1px 4px rgba(0, 23, 53, 0.05)',
  },
}) as ViewStyle;

export const opCardSurface: ViewStyle = {
  backgroundColor: colors.white,
  borderRadius: opLayout.cardRadius,
  padding: opLayout.cardPadding,
  borderWidth: 1,
  borderColor: colors.border.default,
  ...opCardShadow,
};
