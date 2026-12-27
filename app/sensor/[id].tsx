import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { EmptyState } from '@/components/common/EmptyState';
import { SparklineChart } from '@/components/dashboard/SparklineChart';
import { SimulationEditor } from '@/components/sensors/SimulationEditor';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/constants/theme';
import { tr } from '@/i18n';
import { useSensorStore } from '@/store/sensorStore';
import { formatRelativeTime, formatSensorValue } from '@/utils/formatters';
import { isSimulatedSensor } from '@/utils/simulationStatus';

export default function SensorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const sensor = useSensorStore((state) => state.sensors.find((item) => item.id === id));
  const reading = useSensorStore((state) => state.values.get(id));
  const sparkline = useSensorStore((state) => state.sparklineData.get(id));
  const setSimulationConfig = useSensorStore((state) => state.setSimulationConfig);

  if (!sensor) {
    return (
      <EmptyState
        title={tr("Cette mesure n'existe plus")}
        actionLabel={tr("Retour")}
        onAction={() => router.back()}
      />
    );
  }

  const value = reading?.value ?? sensor.lastValue;
  const timestamp = reading?.timestamp ?? sensor.lastReadTime;
  const simulated = isSimulatedSensor(sensor);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: sensor.label ?? sensor.name }} />

      <Card padding="lg" elevated={false}>
        <Text style={styles.value}>
          {value != null ? formatSensorValue(value, sensor.type, sensor.unit) : '—'}
        </Text>
        <Text style={styles.time}>
          {timestamp ? formatRelativeTime(timestamp) : tr("Pas encore de valeur")}
        </Text>
        {sensor.type === 'NUMERIQUE' && sparkline && sparkline.length >= 2 ? (
          <SparklineChart
            data={sparkline}
            width={Math.min(width, 640) - spacing.md * 2 - spacing.lg * 2 - 2}
            height={80}
            strokeWidth={2.5}
          />
        ) : null}
      </Card>

      {simulated ? (
        <Card padding="lg" elevated={false} style={styles.simulation}>
          <Text style={styles.title}>{tr("Mesure simulée")}</Text>
          <Text style={styles.hint}>
            {sensor.simulationConfig?.limits
              ? tr("Ce téléphone n'a pas ce capteur : l'application envoie des valeurs simulées autour de vos limites d'alerte, qu'elles dépassent de temps en temps.")
              : tr("Ce téléphone n'a pas ce capteur : l'application envoie des valeurs simulées.")}
          </Text>
          <SimulationEditor
            key={sensor.id}
            sensor={sensor}
            onChange={(config) => setSimulationConfig(sensor.id, config)}
          />
        </Card>
      ) : null}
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
    gap: spacing.md,
  },
  value: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  time: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
  simulation: {
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
  },
  hint: {
    marginBottom: spacing.sm,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    color: colors.inkMuted,
  },
});
