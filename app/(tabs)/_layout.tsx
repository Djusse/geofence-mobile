import { tr } from '@/i18n';
import { SymbolView } from 'expo-symbols';
import { Tabs, router, type Href } from 'expo-router';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CURVED_TAB_BAR_CONTENT_INSET, CurvedTabBar } from '@/components/ui/CurvedTabBar';
import { colors, typography } from '@/constants/theme';
import { useSensorAvailability } from '@/hooks/useSensorAvailability';
import { useAppStore } from '@/store/appStore';

export default function TabLayout() {
  const consecutiveErrors = useAppStore((state) => state.consecutiveErrors);
  const insets = useSafeAreaInsets();
  useSensorAvailability();

  const tabBarInset = CURVED_TAB_BAR_CONTENT_INSET + Math.max(insets.bottom, 8);

  return (
    <Tabs
      tabBar={(props) => <CurvedTabBar {...props} />}
      screenOptions={{
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: typography.fontWeight.semibold },
        headerShadowVisible: false,
        sceneStyle: { paddingBottom: tabBarInset },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: tr("Dashboard"),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/settings' as Href)}
              style={{ marginRight: 16 }}
              accessibilityRole="button"
              accessibilityLabel={tr("Paramètres")}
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
          title: tr("Capteurs"),
        }}
      />
      <Tabs.Screen
        name="logs"
        options={{
          title: tr("Logs"),
          tabBarBadge: consecutiveErrors > 0 ? consecutiveErrors : undefined,
        }}
      />
    </Tabs>
  );
}
