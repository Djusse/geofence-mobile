import { tr } from '@/i18n';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { SensorCard } from '@/components/sensors/SensorCard';
import { EmptyState } from '@/components/common/EmptyState';
import { MockModeBanner } from '@/components/common/MockModeBanner';
import { colors, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import type { SensorConfig } from '@/types/sensor.types';

export default function SensorsScreen() {
  const sensors = useSensorStore((state) => state.sensors);
  const parameterMappings = useSensorStore((state) => state.parameterMappings);
  const setSimulationConfig = useSensorStore((state) => state.setSimulationConfig);

  const isTransmitting = useAppStore((state) => state.isTransmitting);

  // Seuls les capteurs actifs (enabled) sont affichés — les capteurs inactifs
  // n'ont pas leur place ici, l'utilisateur ne les a pas configurés.
  const activeSensors = sensors.filter((s) => s.enabled);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>{tr("Capteurs actifs")}</Text>
        <Text style={styles.counter}>
          {activeSensors.length > 1 ? tr('{0} actifs', activeSensors.length) : tr('{0} actif', activeSensors.length)}
        </Text>
      </View>

      <MockModeBanner />

      {activeSensors.length === 0 ? (
        <EmptyState
          icon="radio-outline"
          title={tr("Aucun capteur actif")}
          description={tr("Les capteurs configurés via le QR de configuration apparaîtront ici une fois activés.")}
        />
      ) : (
        activeSensors.map((sensor: SensorConfig) => (
          <SensorCard
            key={sensor.id}
            sensor={sensor}
            parameterId={parameterMappings.get(sensor.id) ?? ''}
            onToggle={() => {}}
            onParameterIdChange={() => {}}
            onSimulationChange={setSimulationConfig}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  counter: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
});
