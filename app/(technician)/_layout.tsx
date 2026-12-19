import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { RoleGuard } from '../../components/common/RoleGuard';
import { TechnicianGlobalHeader } from '../../components/technician/TechnicianGlobalHeader';

export default function TechnicianTabsLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'web' ? 8 : 6);
  const tabHeight = (Platform.OS === 'web' ? 62 : 58) + bottomPadding;

  return (
    <RoleGuard allowedRoles={['TECHNICIAN']}>
      <View style={styles.rootContainer}>
        <TechnicianGlobalHeader />

        <View style={styles.tabContainer}>
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: colors.navy[800],
              tabBarInactiveTintColor: colors.text.secondary,
              tabBarStyle: {
                backgroundColor: colors.surface,
                borderTopColor: colors.border.default,
                borderTopWidth: 1,
                height: tabHeight,
                paddingTop: 6,
                paddingBottom: bottomPadding,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.navy[800],
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.04,
                    shadowRadius: 4,
                  },
                  android: {
                    elevation: 6,
                  },
                  default: {
                    boxShadow: '0 -1px 3px rgba(0, 23, 53, 0.04)',
                  },
                }),
              },
              tabBarItemStyle: {
                justifyContent: 'center',
                alignItems: 'center',
                paddingVertical: 1,
              },
              tabBarLabelStyle: {
                fontSize: 11,
                fontWeight: '600',
                lineHeight: 16,
                marginTop: 1,
                paddingBottom: 2,
              },
            }}
          >
            <Tabs.Screen
              name="index"
              options={{
                title: 'Home',
                tabBarLabel: 'Home',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'home' : 'home-outline'}
                    size={22}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="jobs"
              options={{
                title: 'My Jobs',
                tabBarLabel: 'My Jobs',
                popToTopOnBlur: true,
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'construct' : 'construct-outline'}
                    size={22}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
              listeners={{
                tabPress: (e) => {
                  e.preventDefault();
                  if (router.canDismiss()) {
                    router.dismissAll();
                  }
                  router.replace('/(technician)/jobs' as any);
                },
              }}
            />
            <Tabs.Screen
              name="reports"
              options={{
                title: 'Reports',
                tabBarLabel: 'Reports',
                popToTopOnBlur: true,
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'document-text' : 'document-text-outline'}
                    size={22}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
              listeners={{
                tabPress: (e) => {
                  e.preventDefault();
                  if (router.canDismiss()) {
                    router.dismissAll();
                  }
                  router.replace('/(technician)/reports' as any);
                },
              }}
            />
            <Tabs.Screen
              name="profile"
              options={{
                title: 'Profile',
                tabBarLabel: 'Profile',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'person' : 'person-outline'}
                    size={22}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
          </Tabs>
        </View>
      </View>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  tabContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
