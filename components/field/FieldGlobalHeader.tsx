import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { BRAND } from '../../constants/brand';
import { fieldLayout } from '../../constants/fieldTheme';
import { spacing } from '../../constants/theme';

export interface FieldGlobalHeaderProps {
  portalLabel: string;
  homeRoute: '/(technician)' | '/(salesperson)';
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Sticky branded header shared exclusively by Technician and Salesperson portals.
 * Mirrors CustomerGlobalHeader's exact layout, typography, logo treatment,
 * border, and safe-area handling.
 */
export const FieldGlobalHeader: React.FC<FieldGlobalHeaderProps> = ({
  portalLabel,
  homeRoute,
  accessibilityLabel,
  testID,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const segments = useSegments() as string[];

  // Home screens render their own Customer-style hero brand header seamlessly
  // with the overlapping Overview card, matching CustomerGlobalHeader behavior.
  const isHomeScreen =
    segments.length === 0 ||
    (segments.length === 1 &&
      (segments[0] === '(technician)' || segments[0] === '(salesperson)')) ||
    (segments.length === 2 && segments[1] === 'index');

  if (isHomeScreen) {
    return null;
  }

  const topPadding = Math.max(insets.top, Platform.OS === 'web' ? 8 : 4);

  return (
    <View testID={testID} style={[styles.outerContainer, { paddingTop: topPadding }]}>
      <View style={styles.innerContainer}>
        <TouchableOpacity
          onPress={() => router.push(homeRoute as any)}
          activeOpacity={0.7}
          style={styles.brandButton}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          <View style={styles.logoWrapper}>
            <Image
              source={require('../../assets/brand/logo-circular.png')}
              style={styles.brandLogo}
              resizeMode="contain"
              accessible
              accessibilityLabel="SP Solar Solutions circular logo"
            />
          </View>

          <View style={styles.textColumn}>
            <Text style={styles.brandTitle} numberOfLines={1}>
              {BRAND.name}
            </Text>
            <Text style={styles.brandTagline} numberOfLines={1}>
              {portalLabel}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
    zIndex: 1000,
    ...Platform.select({
      ios: {
        shadowColor: colors.navy[800],
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: '0 1px 3px rgba(0, 23, 53, 0.04)',
      },
    }),
  },
  innerContainer: {
    height: fieldLayout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  brandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.navy[900],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold[500],
  },
  brandLogo: {
    width: 34,
    height: 34,
  },
  textColumn: {
    marginLeft: spacing.sm,
    justifyContent: 'center',
    flex: 1,
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontSize: 10.5,
    fontWeight: '500',
    color: colors.text.secondary,
    marginTop: 0.5,
    letterSpacing: 0.1,
  },
});
