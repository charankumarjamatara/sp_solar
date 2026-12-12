import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export default function AdminTechniciansLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Technicians' }} />
      <Stack.Screen name="[id]" options={{ title: 'Technician Profile' }} />
    </Stack>
  );
}
