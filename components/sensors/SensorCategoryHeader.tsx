import { StyleSheet, Text, View } from 'react-native';

import { CategoryIcon } from '@/components/ui/AppIcon';
import { SENSOR_CATEGORY_LABELS } from '@/constants/sensors';
import { colors, spacing, typography } from '@/constants/theme';
import type { SensorCategory } from '@/types/sensor.types';

interface SensorCategoryHeaderProps {
  category: SensorCategory;
}

export function SensorCategoryHeader({ category }: SensorCategoryHeaderProps) {
  const title = SENSOR_CATEGORY_LABELS[category].toUpperCase();

  return (
    <View style={styles.container}>
      <CategoryIcon category={category} size={18} color={colors.inkMuted} />
      <Text style={styles.title}>{title}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.inkMuted,
    letterSpacing: 0.8,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
});

export default SensorCategoryHeader;
