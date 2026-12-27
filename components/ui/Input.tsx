import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  onBlurValidate?: (value: string) => void;
}

export function Input({
  label,
  error,
  onBlurValidate,
  style,
  onBlur,
  onChangeText,
  value,
  ...rest
}: InputProps) {
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={[styles.fieldRow, error ? styles.fieldError : null]}>
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.inkMuted}
          value={value}
          onChangeText={onChangeText}
          onBlur={(event) => {
            onBlur?.(event);
            if (onBlurValidate && value != null) {
              onBlurValidate(value);
            }
          }}
          {...rest}
        />

      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.xs,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.inkSecondary,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
  },
  fieldError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontSize: typography.fontSize.base,
    color: colors.ink,
    paddingVertical: spacing.sm,
  },
  error: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.sm,
    color: colors.error,
  },
});
