import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export const unstable_settings = {
  initialRouteName: 'index',
};

export default function TechnicianReportsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Daily Work Reports' }} />
      <Stack.Screen name="new" options={{ title: 'Submit Daily Report' }} />
      <Stack.Screen name="[id]" options={{ title: 'Report Details' }} />
    </Stack>
  );
}
