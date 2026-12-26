import { tr } from '@/i18n';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { SimulatedBadge, SIMULATED_BADGE_HINT } from '@/components/common/SimulatedBadge';
import { SparklineChart } from '@/components/dashboard/SparklineChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SensorIcon } from '@/components/ui/AppIcon';
import { SENSOR_TYPE_LABELS } from '@/constants/sensors';
import { getFrequencyLabel } from '@/constants/frequencies';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { formatRelativeTime, formatSensorValue } from '@/utils/formatters';
import { isSimulatedSensor } from '@/utils/simulationStatus';

type Freshness = 'fresh' | 'stale' | 'none';

function getFreshness(timestamp: Date | undefined, frequencySeconds: number): Freshness {
  if (!timestamp) {
    return 'none';
  }
  const ageMs = Date.now() - timestamp.getTime();
  return ageMs <= frequencySeconds * 2 * 1000 ? 'fresh' : 'stale';
}

function getFreshnessLabel(freshness: Freshness): string {
  switch (freshness) {
    case 'fresh':
      return tr("À jour");
    case 'stale':
      return tr("Donnée ancienne");
    default:
      return tr("Aucune lecture");
  }
}

function getFreshnessColor(freshness: Freshness): string {
  switch (freshness) {
    case 'fresh':
      return colors.success;
    case 'stale':
      return colors.warning;
    default:
      return colors.inkDisabled;
  }
}

export default function SensorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sensors = useSensorStore((state) => state.sensors);
  const values = useSensorStore((state) => state.values);
  const sparklineData = useSensorStore((state) => state.sparklineData);
  const parameterMappings = useSensorStore((state) => state.parameterMappings);
  const transmissionIntervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);

  const sensor = sensors.find((item) => item.id === id);

  if (!sensor) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>{tr("Capteur introuvable")}</Text>
        <Button title={tr("Retour")} variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }

  const reading = values.get(sensor.id);
  const value = reading?.value ?? sensor.lastValue;
  const timestamp = reading?.timestamp ?? sensor.lastReadTime;
  const sparkline = sparklineData.get(sensor.id) ?? [];
  const parametreId = parameterMappings.get(sensor.id) ?? '—';
  const isSimulated = isSimulatedSensor(sensor);
  const freshness = getFreshness(timestamp, transmissionIntervalSeconds);
  const displayValue = value != null ? formatSensorValue(value, sensor.type, sensor.unit) : '—';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card padding="md">
        <View style={styles.header}>
          <SensorIcon icon={sensor.icon} size={28} color={colors.primary} />
          <View style={styles.headerText}>
            <Text style={styles.name}>{sensor.name}</Text>
            <Text style={styles.description}>{sensor.description}</Text>
          </View>
        </View>

        <View style={styles.badges}>
          <Badge label={SENSOR_TYPE_LABELS[sensor.type]} variant="primary" />
          {isSimulated ? <SimulatedBadge /> : null}
          <Badge
            label={sensor.enabled ? tr('Actif') : tr('Inactif')}
            variant={sensor.enabled ? 'success' : 'neutral'}
          />
        </View>

        {isSimulated ? <Text style={styles.simulatedHint}>{tr(SIMULATED_BADGE_HINT)}</Text> : null}
      </Card>

      <Card padding="md" style={styles.section}>
        <Text style={styles.sectionTitle}>{tr("Valeur actuelle")}</Text>
        <Text style={styles.value}>{displayValue}</Text>
        {sensor.type === 'GEOSPATIAL' &&
        value &&
        typeof value === 'object' &&
        value.type === 'Point' ? (
          <Text style={styles.coords}>
            {tr("Lat ")}{value.coordinates[1].toFixed(6)}{tr(" · Lng ")}{value.coordinates[0].toFixed(6)}
          </Text>
        ) : null}
        <View style={styles.freshnessRow}>
          <View style={[styles.freshnessDot, { backgroundColor: getFreshnessColor(freshness) }]} />
          <Text style={styles.freshnessLabel}>{getFreshnessLabel(freshness)}</Text>
          {timestamp ? (
            <Text style={styles.timestamp}> · {formatRelativeTime(timestamp)}</Text>
          ) : null}
        </View>
      </Card>

      {sensor.type === 'NUMERIQUE' && sparkline.length >= 2 ? (
        <Card padding="md" style={styles.section}>
          <Text style={styles.sectionTitle}>{tr('Historique récent ({0} points)', sparkline.length)}</Text>
          <SparklineChart data={sparkline} width={320} height={80} strokeWidth={2.5} />
        </Card>
      ) : null}

      <Card padding="md" style={styles.section}>
        <Text style={styles.sectionTitle}>{tr("Configuration")}</Text>
        <View style={styles.configRow}>
          <Text style={styles.configLabel}>{tr("Intervalle appareil")}</Text>
          <Text style={styles.configValue}>{getFrequencyLabel(transmissionIntervalSeconds)}</Text>
        </View>
        <View style={styles.configRow}>
          <Text style={styles.configLabel}>{tr("ID paramètre Yowfencer")}</Text>
          <Text style={[styles.configValue, styles.mono]}>{parametreId}</Text>
        </View>
        <View style={styles.configRow}>
          <Text style={styles.configLabel}>{tr("Identifiant capteur")}</Text>
          <Text style={[styles.configValue, styles.mono]}>{sensor.id}</Text>
        </View>
      </Card>

      <Button
        title={tr("Modifier dans Capteurs")}
        variant="secondary"
        onPress={() => {
          router.back();
          router.push('/(tabs)/sensors' as Href);
        }}
        style={styles.action}
      />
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
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  notFoundText: {
    fontSize: typography.fontSize.base,
    color: colors.inkMuted,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  description: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginTop: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  simulatedHint: {
    marginTop: spacing.sm,
    fontSize: typography.fontSize.xs,
    fontStyle: 'italic',
    color: colors.error,
  },
  section: {
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  coords: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkMuted,
  },
  freshnessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  freshnessDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  freshnessLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.inkSecondary,
  },
  timestamp: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  configLabel: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
  configValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
    textAlign: 'right',
    flexShrink: 1,
  },
  mono: {
    fontFamily: typography.fontFamily.mono,
  },
  action: {
    marginTop: spacing.lg,
  },
});
