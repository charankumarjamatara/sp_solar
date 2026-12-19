import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { RoleGuard } from '../../components/common/RoleGuard';
import { AdminGlobalHeader } from '../../components/admin/AdminGlobalHeader';

export default function AdminTabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'web' ? 8 : 6);
  const tabHeight = (Platform.OS === 'web' ? 62 : 58) + bottomPadding;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <View style={styles.rootContainer}>
        <AdminGlobalHeader />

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
                title: 'Dashboard',
                tabBarLabel: 'Home',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'grid' : 'grid-outline'}
                    size={21}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="tickets"
              options={{
                title: 'Tickets',
                tabBarLabel: 'Tickets',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'receipt' : 'receipt-outline'}
                    size={21}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="technicians"
              options={{
                title: 'Technicians',
                tabBarLabel: 'Techs',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'construct' : 'construct-outline'}
                    size={21}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="leads"
              options={{
                title: 'Leads & Sales',
                tabBarLabel: 'Leads',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'trending-up' : 'trending-up-outline'}
                    size={21}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="more"
              options={{
                title: 'Operations',
                tabBarLabel: 'More',
                tabBarIcon: ({ color, focused }) => (
                  <Ionicons
                    name={focused ? 'apps' : 'apps-outline'}
                    size={21}
                    color={focused ? colors.navy[800] : color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="customers"
              options={{
                href: null,
              }}
            />
            <Tabs.Screen
              name="reports"
              options={{
                href: null,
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
