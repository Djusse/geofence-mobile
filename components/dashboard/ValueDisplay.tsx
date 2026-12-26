import { tr } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { SensorIcon } from '@/components/ui/AppIcon';
import { SimulatedBadge } from '@/components/common/SimulatedBadge';
import { SparklineChart } from '@/components/dashboard/SparklineChart';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/appStore';
import type { SensorConfig, SensorValuePayload } from '@/types/sensor.types';
import { formatRelativeTime, formatSensorValue } from '@/utils/formatters';
import { isSimulatedSensor } from '@/utils/simulationStatus';

interface ValueDisplayProps {
  sensor: SensorConfig;
  value?: SensorValuePayload;
  timestamp?: Date;
  showSparkline?: boolean;
  sparklineData?: number[];
  isSimulated?: boolean;
  onPress?: () => void;
}

type Freshness = 'fresh' | 'stale' | 'none';

function getFreshness(timestamp: Date | undefined, frequencySeconds: number): Freshness {
  if (!timestamp) {
    return 'none';
  }
  const ageMs = Date.now() - timestamp.getTime();
  return ageMs <= frequencySeconds * 2 * 1000 ? 'fresh' : 'stale';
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

export function ValueDisplay({
  sensor,
  value,
  timestamp,
  showSparkline = true,
  sparklineData = [],
  isSimulated,
  onPress,
}: ValueDisplayProps) {
  const simulated = isSimulated ?? isSimulatedSensor(sensor);
  const { width: windowWidth } = useWindowDimensions();
  const transmissionIntervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);
  const freshness = getFreshness(timestamp, transmissionIntervalSeconds);
  const displayValue =
    value != null ? formatSensorValue(value, sensor.type, sensor.unit) : '—';
  const sparklineWidth = Math.max(windowWidth - spacing.md * 4, 160);

  const content = (
    <>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <SensorIcon icon={sensor.icon} size={18} color={colors.primary} />
          <Text style={styles.title}>{sensor.name}</Text>
          {simulated ? <SimulatedBadge /> : null}
        </View>
        <View style={styles.headerRight}>
          <View
            style={[styles.freshnessDot, { backgroundColor: getFreshnessColor(freshness) }]}
            testID="freshness-indicator"
          />
          {onPress ? (
            <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
          ) : null}
        </View>
      </View>

      <Animated.Text
        key={displayValue}
        entering={FadeIn.duration(200)}
        style={styles.value}
      >
        {displayValue}
      </Animated.Text>

      {sensor.type === 'GEOSPATIAL' && value && typeof value === 'object' && value.type === 'Point' ? (
        <Text style={styles.coordsHint}>
          {tr("Lat ")}{value.coordinates[1].toFixed(4)}{tr(" · Lng ")}{value.coordinates[0].toFixed(4)}
        </Text>
      ) : null}

      {showSparkline && sensor.type === 'NUMERIQUE' && sparklineData.length >= 2 ? (
        <View style={styles.sparkline}>
          <SparklineChart data={sparklineData} width={sparklineWidth} height={36} />
        </View>
      ) : null}

      {timestamp ? (
        <Text style={styles.timestamp}>{formatRelativeTime(timestamp)}</Text>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={tr("Voir le détail de {0}", sensor.name)}
      >
        <Card style={styles.card} padding="md">
          {content}
        </Card>
      </Pressable>
    );
  }

  return (
    <Card style={styles.card} padding="md">
      {content}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.inkSecondary,
    flex: 1,
  },
  freshnessDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  value: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  coordsHint: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    fontFamily: typography.fontFamily.mono,
  },
  sparkline: {
    marginTop: spacing.sm,
  },
  timestamp: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
  },
});

export default ValueDisplay;
