import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export default function AdminTicketsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Service Tickets' }} />
      <Stack.Screen name="[id]" options={{ title: 'Ticket Details' }} />
    </Stack>
  );
}
