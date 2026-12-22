import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDefaultRouteForRole } from '../components/common/RoleGuard';
import { colors } from '../constants/colors';
import { useAuth } from '../hooks/useAuth';

/**
 * Root entry route.
 * The duplicate custom splash screen has been removed so the native Expo splash screen
 * transitions directly to role selection (no valid session) or the active portal dashboard.
 */
export default function IndexRoute() {
  const { isAuthenticated, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.nativeBackdrop}>
        <StatusBar style="light" />
      </View>
    );
  }

  const targetRoute =
    isAuthenticated && role ? getDefaultRouteForRole(role) : '/(auth)/select-role';

  return <Redirect href={targetRoute as any} />;
}

const styles = StyleSheet.create({
  nativeBackdrop: {
    flex: 1,
    backgroundColor: colors.navy[800],
  },
});
