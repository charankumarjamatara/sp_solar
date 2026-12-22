import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Keyboard,
} from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../components/common/ScreenWrapper';
import { AppInput } from '../../components/ui/AppInput';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { useAuth } from '../../hooks/useAuth';
import { AUTH_ROLE_MAP, isValidUserRole } from '../../constants/authRoles';
import { colors } from '../../constants/colors';
import { spacing, typography, borderRadius } from '../../constants/theme';
import { BRAND } from '../../constants/brand';

export default function LoginScreen() {
  const router = useRouter();
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const { login, isLoading: isAuthLoading } = useAuth();

  const hasValidRole = isValidUserRole(roleParam);
  const selectedRole = hasValidRole ? roleParam : null;
  const roleConfig = selectedRole ? AUTH_ROLE_MAP[selectedRole] : null;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLockRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  if (!selectedRole || !roleConfig) {
    return <Redirect href={'/(auth)/select-role' as any} />;
  }

  const isBusy = isSubmitting || isAuthLoading;

  const handleBackToRoleSelection = () => {
    if (isBusy) return;
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/select-role' as any);
    }
  };

  const handleSignIn = async () => {
    // Synchronous guard prevents duplicate login submissions on rapid taps
    if (submitLockRef.current || isBusy) {
      return;
    }

    setUsernameError(null);
    setPasswordError(null);
    setGeneralError(null);

    const trimmedUsername = username.trim();
    let hasValidationError = false;

    if (!trimmedUsername) {
      setUsernameError('Username is required.');
      hasValidationError = true;
    }

    if (!password) {
      setPasswordError('Password is required.');
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    Keyboard.dismiss();
    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      await login({
        username: trimmedUsername,
        password,
        expectedRole: selectedRole,
      });
      // AuthLayout handles the single declarative redirect into the matching portal
      // once AuthContext commits the verified session.
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setGeneralError(
          err instanceof Error
            ? err.message
            : 'Invalid username or password. Please verify your credentials and try again.'
        );
      }
    } finally {
      submitLockRef.current = false;
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <ScreenWrapper
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentContainerStyle={styles.container}
    >
      {/* Top Back Navigation to Role Selection */}
      <View style={styles.topNavRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackToRoleSelection}
          activeOpacity={0.75}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Back to role selection"
        >
          <Ionicons name="arrow-back" size={18} color={colors.navy[800]} />
          <Text style={styles.backButtonText}>Change Account Type</Text>
        </TouchableOpacity>
      </View>

      {/* 1. BRAND SECTION - Official SP Solar Solutions Logo & Identity */}
      <View style={styles.brandHeader}>
        <View style={styles.brandRow}>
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
              {BRAND.tagline}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. LOGIN FORM CARD */}
      <AppCard style={styles.formCard} variant="elevated">
        <View style={styles.rolePill}>
          <Ionicons name={roleConfig.icon} size={14} color={colors.navy[800]} />
          <Text style={styles.rolePillText}>{roleConfig.label}</Text>
        </View>

        <Text style={styles.formTitle}>{roleConfig.loginTitle}</Text>
        <Text style={styles.formSubtitle}>{roleConfig.loginSubtitle}</Text>

        {/* General Error Banner */}
        {generalError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={20} color="#B42318" style={styles.errorIcon} />
            <Text style={styles.errorBannerText}>{generalError}</Text>
          </View>
        ) : null}

        {/* Username Input */}
        <AppInput
          label="Username"
          placeholder="Enter your username"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            if (usernameError) setUsernameError(null);
            if (generalError) setGeneralError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          leftIcon={
            <Ionicons
              name="person-outline"
              size={19}
              color={colors.text.secondary}
            />
          }
          error={usernameError || undefined}
          editable={!isBusy}
          containerStyle={styles.inputSpacing}
        />

        {/* Password Input */}
        <AppInput
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (passwordError) setPasswordError(null);
            if (generalError) setGeneralError(null);
          }}
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          leftIcon={
            <Ionicons
              name="lock-closed-outline"
              size={19}
              color={colors.text.secondary}
            />
          }
          error={passwordError || undefined}
          editable={!isBusy}
          containerStyle={styles.inputSpacing}
          onSubmitEditing={handleSignIn}
          returnKeyType="done"
        />

        {/* Sign In CTA */}
        <AppButton
          title={`Sign In as ${roleConfig.label}`}
          variant="primary"
          size="lg"
          onPress={handleSignIn}
          isLoading={isBusy}
          disabled={isBusy}
          style={styles.submitButton}
        />
      </AppCard>

      {/* 3. SUPPORT FOOTER */}
      <View style={styles.supportContainer}>
        <Text style={styles.supportText}>Need help accessing your account?</Text>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleBackToRoleSelection}
          accessibilityRole="button"
        >
          <Text style={styles.supportLink}>Switch Account Type</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    flexGrow: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
  },
  backButtonText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.navy[800],
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: colors.navy[900],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.gold[500],
  },
  brandLogo: {
    width: 40,
    height: 40,
  },
  brandTextColumn: {
    marginLeft: spacing.sm + 2,
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy[800],
    letterSpacing: -0.2,
  },
  brandTagline: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.text.secondary,
    marginTop: 1,
    letterSpacing: 0.1,
  },
  formCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.large,
    backgroundColor: colors.surface,
    marginBottom: spacing.xl,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: colors.gold[100],
    borderWidth: 1,
    borderColor: colors.gold[300],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    marginBottom: spacing.sm,
  },
  rolePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  formTitle: {
    fontSize: typography.headingLarge.fontSize,
    fontWeight: typography.headingLarge.fontWeight as any,
    color: colors.primary.navy,
    marginBottom: spacing.xs,
  },
  formSubtitle: {
    fontSize: typography.body.fontSize,
    color: colors.text.secondary,
    lineHeight: typography.body.lineHeight,
    marginBottom: spacing.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: borderRadius.medium,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: spacing.lg,
  },
  errorIcon: {
    marginRight: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#B42318',
    fontWeight: '500',
    lineHeight: 18,
  },
  inputSpacing: {
    marginBottom: spacing.md,
  },
  submitButton: {
    marginTop: spacing.md,
  },
  supportContainer: {
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: spacing.xl,
  },
  supportText: {
    fontSize: typography.bodyMedium.fontSize,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  supportLink: {
    fontSize: typography.bodyMedium.fontSize,
    color: colors.primary.gold,
    fontWeight: '600',
  },
});
