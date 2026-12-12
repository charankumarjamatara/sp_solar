import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export default function AdminCustomersLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Customers' }} />
      <Stack.Screen name="[id]" options={{ title: 'Customer Profile' }} />
    </Stack>
  );
}
