import React, { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from '../store/AuthContext';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../constants/colors';

// Keep the native splash screen visible until auth session restoration completes
SplashScreen.preventAutoHideAsync().catch(() => {});

try {
  SplashScreen.setOptions({
    duration: 400,
    fade: true,
  });
} catch {
  // Ignore on environments that do not support native splash options (e.g. web/older clients)
}

function RootNavigator() {
  const { isLoading } = useAuth();
  const hasHiddenSplashRef = useRef(false);

  useEffect(() => {
    if (isLoading || hasHiddenSplashRef.current) return;

    // Wait two animation frames so the target screen paints cleanly before the native splash fades out
    const frameId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!hasHiddenSplashRef.current) {
          hasHiddenSplashRef.current = true;
          SplashScreen.hideAsync().catch(() => {});
        }
      });
    });

    return () => cancelAnimationFrame(frameId);
  }, [isLoading]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          animation: 'none',
          contentStyle: { backgroundColor: colors.navy[800] },
        }}
      />
      <Stack.Screen name="(customer)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(technician)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(salesperson)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
