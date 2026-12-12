import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export default function AdminLeadsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Sales & Leads' }} />
      <Stack.Screen name="[id]" options={{ title: 'Lead Details' }} />
      <Stack.Screen name="salesperson/[id]" options={{ title: 'Salesperson Profile' }} />
    </Stack>
  );
}
