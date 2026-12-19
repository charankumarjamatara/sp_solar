import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export const unstable_settings = {
  initialRouteName: 'index',
};

export default function SalespersonLeadsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'My Leads' }} />
      <Stack.Screen name="[id]" options={{ title: 'Lead Details' }} />
    </Stack>
  );
}
