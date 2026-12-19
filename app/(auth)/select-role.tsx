import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppCard } from '../../components/ui/AppCard';
import { AUTH_ROLE_OPTIONS } from '../../constants/authRoles';
import { BRAND } from '../../constants/brand';
import { colors } from '../../constants/colors';
import { borderRadius, shadows, spacing } from '../../constants/theme';
import { UserRole } from '../../types/auth';

export default function SelectRoleScreen() {
  const router = useRouter();

  const handleSelectRole = (role: UserRole) => {
    router.push({
      pathname: '/(auth)/login',
      params: { role },
    } as any);
  };

  return (
    <ScreenWrapper
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentContainerStyle={styles.container}
    >
      {/* Official Brand Header */}
      <View style={styles.headerSection}>
        <View style={styles.logoRow}>
          <View style={styles.logoWrapper}>
            <Image
              source={require('../../assets/brand/logo-circular.png')}
              style={styles.brandLogo}
              resizeMode="contain"
              accessible
              accessibilityLabel="SP Solar Solutions circular logo"
            />
          </View>
          <View style={styles.brandTextCol}>
            <Text style={styles.brandName} numberOfLines={1}>
              {BRAND.name}
            </Text>
            <Text style={styles.brandTagline} numberOfLines={1}>
              {BRAND.tagline}
            </Text>
          </View>
        </View>

        <Text style={styles.welcomeTitle}>Welcome to {BRAND.name}</Text>
        <Text style={styles.instructionText}>
          Select your account type to continue.
        </Text>
      </View>

      {/* Three Role Selection Cards */}
      <View style={styles.cardsStack}>
        {AUTH_ROLE_OPTIONS.map((option) => (
          <AppCard
            key={option.role}
            variant="elevated"
            style={styles.roleCard}
            onPress={() => handleSelectRole(option.role)}
          >
            <View style={styles.cardRow}>
              <View style={styles.roleIconCircle}>
                <Ionicons
                  name={option.icon}
                  size={22}
                  color={colors.navy[800]}
                />
              </View>

              <View style={styles.roleTextCol}>
                <Text style={styles.roleTitle}>{option.label}</Text>
                <Text style={styles.roleDescription}>
                  {option.cardDescription}
                </Text>
              </View>

              <View style={styles.chevronCircle}>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.navy[800]}
                />
              </View>
            </View>
          </AppCard>
        ))}
      </View>

      {/* Footer Note */}
      <View style={styles.footerSection}>
        <Text style={styles.footerText}>
          SP Solar Solutions Unified Mobile Platform
        </Text>
        <TouchableOpacity activeOpacity={0.7} accessibilityRole="text">
          <Text style={styles.supportText}>{BRAND.support.hours}</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.md,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  headerSection: {
    marginBottom: spacing.xl,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoWrapper: {
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: 'hidden',
    backgroundColor: colors.navy[900],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.gold[500],
  },
  brandLogo: {
    width: 42,
    height: 42,
  },
  brandTextCol: {
    marginLeft: spacing.sm + 2,
    flex: 1,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.text.secondary,
    marginTop: 1,
  },
  welcomeTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  cardsStack: {
    gap: spacing.sm + 2,
    marginBottom: spacing.xl,
  },
  roleCard: {
    padding: spacing.md,
    borderRadius: borderRadius.large,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  roleIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.navy[50],
    borderWidth: 1,
    borderColor: colors.navy[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTextCol: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy[800],
    marginBottom: 2,
  },
  roleDescription: {
    fontSize: 12.5,
    color: colors.text.secondary,
    lineHeight: 17.5,
  },
  chevronCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerSection: {
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: spacing.md,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  supportText: {
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 3,
  },
});
