import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { colors } from '../../constants/colors';
import { isValidUserRole } from '../../constants/authRoles';
import { useAuth } from '../../hooks/useAuth';
import { getDefaultRouteForRole } from '../../components/common/RoleGuard';

export default function AuthLayout() {
  const { isAuthenticated, isLoading, role } = useAuth();

  // Single declarative redirect owner after login or when already authenticated.
  // Prevents duplicate router.replace() calls between AuthLayout and LoginScreen.
  if (!isLoading && isAuthenticated && isValidUserRole(role)) {
    return <Redirect href={getDefaultRouteForRole(role) as any} />;
  }

  return (
    <Stack
      initialRouteName="select-role"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="select-role" options={{ title: 'Select Role' }} />
      <Stack.Screen name="login" options={{ title: 'Login' }} />
    </Stack>
  );
}
