import React, { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { colors } from '../../constants/colors';
import { useAuth } from '../../hooks/useAuth';
import { getDefaultRouteForRole } from '../../components/common/RoleGuard';

export default function AuthLayout() {
  const router = useRouter();
  const { isAuthenticated, isLoading, role } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated && role) {
      router.replace(getDefaultRouteForRole(role) as any);
    }
  }, [isLoading, isAuthenticated, role, router]);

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
