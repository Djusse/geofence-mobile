import { useEffect } from 'react';
import { tr } from '@/i18n';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon, STATUS_ICON_MAP } from '@/components/ui/AppIcon';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import type { TransmissionStatus } from '@/types/common.types';

interface StatusBadgeProps {
  status: TransmissionStatus;
  size?: 'sm' | 'md' | 'lg';
}

const STATUS_CONFIG: Record<
  TransmissionStatus,
  { label: string; color: string; backgroundColor: string }
> = {
  ACTIF: {
    get label() { return tr('ACTIF'); },
    color: colors.success,
    backgroundColor: colors.successLight,
  },
  ERREUR: {
    get label() { return tr('ERREUR'); },
    color: colors.error,
    backgroundColor: colors.errorLight,
  },
  PAUSE: {
    get label() { return tr('PAUSE'); },
    color: colors.warning,
    backgroundColor: colors.warningLight,
  },
  INACTIF: {
    get label() { return tr('INACTIF'); },
    color: colors.inkDisabled,
    backgroundColor: colors.surface,
  },
};

const SIZE_CONFIG = {
  sm: { fontSize: typography.fontSize.xs, paddingH: spacing.sm, paddingV: spacing.xs, iconSize: 12 },
  md: { fontSize: typography.fontSize.sm, paddingH: spacing.sm, paddingV: spacing.xs, iconSize: 14 },
  lg: { fontSize: typography.fontSize.base, paddingH: spacing.md, paddingV: spacing.sm, iconSize: 16 },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const sizeConfig = SIZE_CONFIG[size];
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (status === 'ACTIF') {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
      return;
    }
    pulse.value = 1;
  }, [status, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.backgroundColor,
          paddingHorizontal: sizeConfig.paddingH,
          paddingVertical: sizeConfig.paddingV,
        },
      ]}
      testID="status-badge"
    >
      <Animated.View style={[styles.icon, pulseStyle]}>
        <AppIcon
          name={STATUS_ICON_MAP[status]}
          size={sizeConfig.iconSize}
          color={config.color}
        />
      </Animated.View>
      <Text style={[styles.label, { color: config.color, fontSize: sizeConfig.fontSize }]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    fontWeight: typography.fontWeight.semibold,
    letterSpacing: 0.5,
  },
});

export default StatusBadge;
