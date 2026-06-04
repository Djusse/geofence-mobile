import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { borderRadius, colors, shadows, spacing, typography } from '@/constants/theme';
import { useToastStore, type ToastVariant } from '@/store/toastStore';

function getToastColors(variant: ToastVariant) {
  switch (variant) {
    case 'success':
      return { bg: colors.successLight, border: colors.success, icon: 'checkmark-circle' as const };
    case 'error':
      return { bg: colors.errorLight, border: colors.error, icon: 'close-circle' as const };
    default:
      return { bg: colors.primaryPale, border: colors.primary, icon: 'information-circle' as const };
  }
}

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const message = useToastStore((state) => state.message);
  const variant = useToastStore((state) => state.variant);
  const hideToast = useToastStore((state) => state.hideToast);
  const translateY = useSharedValue(120);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (message) {
      translateY.value = withSpring(0, { damping: 18, stiffness: 220 });
      opacity.value = withTiming(1, { duration: 200 });
      return;
    }
    translateY.value = withTiming(120, { duration: 200 });
    opacity.value = withTiming(0, { duration: 200 });
  }, [message, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!message) {
    return null;
  }

  const toastColors = getToastColors(variant);

  return (
    <Animated.View
      style={[styles.container, { bottom: insets.bottom + spacing.md }, animatedStyle]}
      pointerEvents="box-none"
    >
      <Pressable
        style={[styles.toast, { backgroundColor: toastColors.bg, borderColor: toastColors.border }]}
        onPress={hideToast}
        accessibilityRole="alert"
      >
        <Ionicons name={toastColors.icon} size={20} color={toastColors.border} />
        <Text style={styles.message}>{message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.md,
  },
  message: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.ink,
    fontWeight: typography.fontWeight.medium,
  },
});

export default ToastHost;
