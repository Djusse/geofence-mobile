import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  style?: ViewStyle;
  testID?: string;
}

function getVariantStyles(variant: ButtonVariant, disabled: boolean) {
  switch (variant) {
    case 'secondary':
      return {
        container: {
          backgroundColor: colors.white,
          borderColor: colors.border,
          borderWidth: 1,
        },
        text: { color: disabled ? colors.inkDisabled : colors.ink },
      };
    case 'danger':
      return {
        container: {
          backgroundColor: colors.errorLight,
          borderColor: colors.error,
          borderWidth: 1,
        },
        text: { color: disabled ? colors.inkDisabled : colors.error },
      };
    case 'ghost':
      return {
        container: {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
        },
        text: { color: disabled ? colors.inkDisabled : colors.primary },
      };
    case 'primary':
    default:
      return {
        container: {
          backgroundColor: disabled ? colors.inkDisabled : colors.primary,
          borderColor: disabled ? colors.inkDisabled : colors.primary,
          borderWidth: 1,
        },
        text: { color: colors.white },
      };
  }
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  leftIcon,
  style,
  testID,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const variantStyles = getVariantStyles(variant, isDisabled);

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyles.container,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? colors.white : colors.primary}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
          <Text style={[styles.label, variantStyles.text]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: spacing.sm,
  },
  label: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.6,
  },
});

export default Button;
