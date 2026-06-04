import { StyleSheet, Text, View } from 'react-native';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';

interface StepIndicatorProps {
  steps: string[];
  currentStep: number;
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {steps.map((label, index) => (
        <View key={label} style={styles.stepWrapper}>
          <View style={styles.stepContent} accessibilityRole="tab" accessibilityState={{ selected: index === currentStep }}>
            <View
              style={[
                styles.dot,
                index === currentStep && styles.dotActive,
                index < currentStep && styles.dotCompleted,
              ]}
            >
              <Text
                style={[
                  styles.dotText,
                  (index === currentStep || index < currentStep) && styles.dotTextActive,
                ]}
              >
                {index + 1}
              </Text>
            </View>
            <Text style={[styles.label, index === currentStep && styles.labelActive]} numberOfLines={1}>
              {label}
            </Text>
          </View>
          {index < steps.length - 1 ? <View style={styles.connector} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  stepWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepContent: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
  dotCompleted: {
    backgroundColor: colors.success,
  },
  dotText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.inkMuted,
  },
  dotTextActive: {
    color: colors.white,
  },
  label: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    fontWeight: typography.fontWeight.medium,
    textAlign: 'center',
  },
  labelActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  connector: {
    width: 16,
    height: 2,
    backgroundColor: colors.border,
    marginTop: 13,
  },
});

export default StepIndicator;
