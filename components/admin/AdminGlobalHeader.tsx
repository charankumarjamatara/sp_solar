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
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { BRAND } from '../../constants/brand';
import { borderRadius, spacing } from '../../constants/theme';

export interface AdminGlobalHeaderProps {
  testID?: string;
}

/**
 * Shared sticky enterprise header for the SP Solar Solutions Admin panel.
 * Displays the official circular logo, brand title, and Admin workspace indicator.
 */
export const AdminGlobalHeader: React.FC<AdminGlobalHeaderProps> = ({
  testID = 'admin-global-header',
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'web' ? 8 : 4);

  return (
    <View testID={testID} style={[styles.outerContainer, { paddingTop: topPadding }]}>
      <View style={styles.innerContainer}>
        <TouchableOpacity
          onPress={() => router.push('/(admin)' as any)}
          activeOpacity={0.75}
          style={styles.brandButton}
          accessibilityRole="button"
          accessibilityLabel="SP Solar Admin Dashboard"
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
              Admin Operations Portal
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.rightRow}>
          <View style={styles.rolePill}>
            <View style={styles.roleDot} />
            <Text style={styles.roleText}>ADMIN</Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(admin)/reports' as any)}
            style={styles.iconBtn}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Open Reports and Analytics"
          >
            <Ionicons name="bar-chart-outline" size={18} color={colors.navy[800]} />
          </TouchableOpacity>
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
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  brandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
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
    fontWeight: '600',
    color: colors.gold[700],
    marginTop: 0.5,
    letterSpacing: 0.1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy[800],
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    gap: 5,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold[400],
  },
  roleText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
