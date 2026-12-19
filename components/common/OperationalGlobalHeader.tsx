import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { BRAND } from '../../constants/brand';
import { opLayout, opTypography } from '../../constants/operationalTheme';

export interface OperationalGlobalHeaderProps {
  portalLabel: string;
  roleBadge: 'ADMIN' | 'TECH' | 'SALES';
  homeRoute: '/(admin)' | '/(technician)' | '/(salesperson)';
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Unified sticky brand header shared across the Admin, Technician, and Salesperson portals.
 * Uses the official SP Solar Solutions circular logo asset and excludes duplicate shortcut buttons.
 */
export const OperationalGlobalHeader: React.FC<OperationalGlobalHeaderProps> = ({
  portalLabel,
  roleBadge,
  homeRoute,
  accessibilityLabel,
  testID,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'web' ? 8 : 4);

  return (
    <View testID={testID} style={[styles.outerContainer, { paddingTop: topPadding }]}>
      <View style={styles.innerContainer}>
        <TouchableOpacity
          onPress={() => router.push(homeRoute as any)}
          activeOpacity={0.75}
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

        <View style={styles.rolePill}>
          <View style={styles.roleDot} />
          <Text style={styles.roleText}>{roleBadge}</Text>
        </View>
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
    height: opLayout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: opLayout.screenPadding,
  },
  brandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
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
    marginLeft: 10,
    justifyContent: 'center',
    flex: 1,
  },
  brandTitle: {
    fontFamily: opTypography.pageTitle.fontFamily,
    fontSize: 15,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontFamily: opTypography.caption.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 0.5,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[800],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: opLayout.pillRadius,
    gap: 5,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold[400],
  },
  roleText: {
    fontFamily: opTypography.caption.fontFamily,
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.6,
  },
});
