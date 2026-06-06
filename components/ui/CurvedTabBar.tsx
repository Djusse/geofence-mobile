import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { haptics } from '@/utils/haptics';

type IoniconName = keyof typeof Ionicons.glyphMap;

const BAR_HEIGHT = 64;
const BAR_MARGIN_H = 20;
const BAR_MARGIN_BOTTOM = 12;
const BAR_RADIUS = 32;
const CIRCLE_LIFT = 22;
const ACTIVE_CIRCLE = 54;
const ICON_SIZE = 22;

export const CURVED_TAB_BAR_CONTENT_INSET =
  BAR_HEIGHT + CIRCLE_LIFT + BAR_MARGIN_BOTTOM;

const TAB_ICONS: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  dashboard: { active: 'speedometer', inactive: 'speedometer-outline' },
  sensors: { active: 'hardware-chip', inactive: 'hardware-chip-outline' },
  logs: { active: 'list', inactive: 'list-outline' },
};

const SPRING_CONFIG = { damping: 18, stiffness: 200, mass: 0.7 };

export function CurvedTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [layoutWidth, setLayoutWidth] = useState(0);
  const centerX = useSharedValue(0);

  const tabWidth = layoutWidth / state.routes.length;

  const updateCenter = (index: number, width: number, animate: boolean) => {
    if (width <= 0) {
      return;
    }
    const target = ((index + 0.5) * width) / state.routes.length;
    centerX.value = animate ? withSpring(target, SPRING_CONFIG) : target;
  };

  useEffect(() => {
    updateCenter(state.index, layoutWidth, true);
  }, [state.index, layoutWidth, state.routes.length]);

  const onBarLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setLayoutWidth(width);
    updateCenter(state.index, width, false);
  };

  const activeRoute = state.routes[state.index];
  const activeOptions = descriptors[activeRoute.key].options;
  const activeBadge = activeOptions.tabBarBadge;
  const activeIcons = TAB_ICONS[activeRoute.name] ?? TAB_ICONS.dashboard;
  const activeTitle = (activeOptions.title ?? activeRoute.name) as string;

  const animatedActiveCircleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: centerX.value - ACTIVE_CIRCLE / 2 }],
  }));

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 8) + BAR_MARGIN_BOTTOM,
          paddingHorizontal: BAR_MARGIN_H,
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.barContainer} onLayout={onBarLayout}>
        <View style={styles.barShape} />

        <Animated.View
          style={[styles.activeCircle, animatedActiveCircleStyle]}
          pointerEvents="none"
        >
          <LinearGradient
            colors={[colors.gradientMid, colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.activeCircleGradient}
          >
            <Ionicons name={activeIcons.active} size={ICON_SIZE} color={colors.white} />
          </LinearGradient>
          {activeBadge != null ? (
            <View style={styles.activeBadge}>
              <Text style={styles.badgeText}>
                {typeof activeBadge === 'number' && activeBadge > 99 ? '99+' : String(activeBadge)}
              </Text>
            </View>
          ) : null}
        </Animated.View>

        <View style={styles.tabsRow}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const icons = TAB_ICONS[route.name] ?? TAB_ICONS.dashboard;
            const badge = options.tabBarBadge;
            const title = (options.title ?? route.name) as string;

            const onPress = () => {
              haptics.light();
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? title}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabButton}
              >
                <TabContent
                  index={index}
                  centerX={centerX}
                  tabWidth={tabWidth}
                  icon={icons.inactive}
                  label={title}
                  badge={badge}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

interface TabContentProps {
  index: number;
  centerX: SharedValue<number>;
  tabWidth: number;
  icon: IoniconName;
  label: string;
  badge?: number | string;
}

function TabContent({ index, centerX, tabWidth, icon, label, badge }: TabContentProps) {
  const slotCenter = (index + 0.5) * tabWidth;

  const animatedInactiveStyle = useAnimatedStyle(() => {
    if (tabWidth <= 0) {
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }
    const distance = Math.abs(centerX.value - slotCenter);
    const proximity = interpolate(distance, [0, tabWidth * 0.5], [0, 1], 'clamp');
    return {
      opacity: withTiming(proximity, { duration: 120 }),
      transform: [{ translateY: interpolate(proximity, [0, 1], [6, 0]) }],
    };
  });

  const animatedLabelStyle = useAnimatedStyle(() => {
    if (tabWidth <= 0) {
      return { opacity: 1 };
    }
    const distance = Math.abs(centerX.value - slotCenter);
    const proximity = interpolate(distance, [0, tabWidth * 0.5], [0, 1], 'clamp');
    return { opacity: withTiming(proximity, { duration: 120 }) };
  });

  return (
    <View style={styles.tabContent}>
      <Animated.View style={[styles.inactiveIconWrap, animatedInactiveStyle]}>
        <Ionicons name={icon} size={ICON_SIZE} color={colors.inkMuted} />
        {badge != null ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {typeof badge === 'number' && badge > 99 ? '99+' : String(badge)}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Animated.Text style={[styles.tabLabel, animatedLabelStyle]} numberOfLines={1}>
        {label}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  barContainer: {
    height: BAR_HEIGHT + CIRCLE_LIFT,
  },
  barShape: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: CIRCLE_LIFT,
    height: BAR_HEIGHT,
    backgroundColor: colors.primaryUltraLight,
    borderRadius: BAR_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.primaryPale,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12,
  },
  tabsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: CIRCLE_LIFT,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: BAR_HEIGHT,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  activeCircle: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: ACTIVE_CIRCLE,
    height: ACTIVE_CIRCLE,
    borderRadius: ACTIVE_CIRCLE / 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  activeCircleGradient: {
    flex: 1,
    borderRadius: ACTIVE_CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  activeBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
});
