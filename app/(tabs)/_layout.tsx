import { SymbolView } from 'expo-symbols';
import { Tabs, router, type Href } from 'expo-router';
import { Pressable } from 'react-native';

import { colors, typography } from '@/constants/theme';
import { useSensorAvailability } from '@/hooks/useSensorAvailability';
import { useAppStore } from '@/store/appStore';

export default function TabLayout() {
  const consecutiveErrors = useAppStore((state) => state.consecutiveErrors);
  useSensorAvailability();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
        },
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: typography.fontWeight.semibold },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'gauge.with.dots.needle.67percent', android: 'speed', web: 'speed' }}
              tintColor={color}
              size={24}
            />
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/settings' as Href)}
              style={{ marginRight: 16 }}
              accessibilityRole="button"
              accessibilityLabel="Paramètres"
            >
              {({ pressed }) => (
                <SymbolView
                  name={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
                  size={22}
                  tintColor={colors.inkSecondary}
                  style={{ opacity: pressed ? 0.5 : 1 }}
                />
              )}
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="sensors"
        options={{
          title: 'Capteurs',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'sensor.tag.radiowaves.forward', android: 'sensors', web: 'sensors' }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="logs"
        options={{
          title: 'Logs',
          tabBarBadge: consecutiveErrors > 0 ? consecutiveErrors : undefined,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'list.bullet.rectangle', android: 'list', web: 'list' }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
    </Tabs>
  );
}
