import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';

export type BadgeVariant =
  | 'primary'
  | 'success'
  | 'error'
  | 'warning'
  | 'pause'
  | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

function getVariantStyles(variant: BadgeVariant) {
  switch (variant) {
    case 'success':
      return { backgroundColor: colors.successLight, color: colors.success };
    case 'error':
      return { backgroundColor: colors.errorLight, color: colors.error };
    case 'warning':
      return { backgroundColor: colors.warningLight, color: colors.warning };
    case 'pause':
      return { backgroundColor: colors.pauseLight, color: colors.pause };
    case 'neutral':
      return { backgroundColor: colors.surface, color: colors.inkMuted };
    case 'primary':
    default:
      return { backgroundColor: colors.primaryPale, color: colors.primary };
  }
}

export function Badge({ label, variant = 'primary', style }: BadgeProps) {
  const variantStyles = getVariantStyles(variant);

  return (
    <View style={[styles.badge, { backgroundColor: variantStyles.backgroundColor }, style]}>
      <Text style={[styles.label, { color: variantStyles.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});

export default Badge;
