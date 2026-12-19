import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../constants/colors';

export const unstable_settings = {
  initialRouteName: 'index',
};

export default function TechnicianJobsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'My Assigned Jobs' }} />
      <Stack.Screen name="[id]" options={{ title: 'Job Execution' }} />
    </Stack>
  );
}
