import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SimulatedBadge } from '@/components/common/SimulatedBadge';
import { Button } from '@/components/ui/Button';
import { SensorIcon } from '@/components/ui/AppIcon';
import { colors, spacing, typography } from '@/constants/theme';
import { tr } from '@/i18n';
import type { SensorConfig, SensorValue } from '@/types/sensor.types';
import { formatSensorValue } from '@/utils/formatters';
import { isSimulatedSensor } from '@/utils/simulationStatus';

interface MeasureRowProps {
  sensor: SensorConfig;
  reading?: SensorValue;
  first: boolean;
  onPress: () => void;
  onActivate: () => void;
}

export function MeasureRow({ sensor, reading, first, onPress, onActivate }: MeasureRowProps) {
  const value = reading?.value ?? sensor.lastValue;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !first && styles.separator, pressed && styles.pressed]}
    >
      <SensorIcon icon={sensor.icon} size={20} color={colors.inkMuted} />
      <View style={styles.label}>
        <Text style={styles.name}>{sensor.label ?? sensor.name}</Text>
        {isSimulatedSensor(sensor) ? <SimulatedBadge /> : null}
      </View>
      {sensor.enabled ? (
        <>
          <Text style={styles.value}>
            {value != null ? formatSensorValue(value, sensor.type, sensor.unit) : '—'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.inkDisabled} />
        </>
      ) : (
        <Button title={tr("Activer")} variant="secondary" onPress={onActivate} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  separator: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
  },
});
