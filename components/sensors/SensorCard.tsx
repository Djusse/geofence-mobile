import { tr } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import { SimulatedBadge, SIMULATED_BADGE_HINT } from '@/components/common/SimulatedBadge';
import { SensorIcon } from '@/components/ui/AppIcon';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SENSOR_TYPE_LABELS } from '@/constants/sensors';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import type { SensorConfig, SimulationConfig } from '@/types/sensor.types';
import { DEFAULT_GEOSPATIAL_BOUNDS } from '@/utils/customSensors';
import { formatRelativeTime, formatSensorValue } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';
import { isSimulatedSensor } from '@/utils/simulationStatus';
import {
  validateGeospatialBounds,
  validateNumericRange,
  validateStringValues,
} from '@/utils/validators';

interface SensorCardProps {
  sensor: SensorConfig;
  parameterId?: string;
  onToggle: (id: string) => void;
  onParameterIdChange: (sensorId: string, parameterId: string) => void;
  onSimulationChange: (sensorId: string, config: SimulationConfig) => void;
  onDelete?: (id: string) => void;
}

function getTypeBadgeVariant(type: SensorConfig['type']): 'primary' | 'success' | 'neutral' {
  switch (type) {
    case 'GEOSPATIAL':
      return 'success';
    case 'CHAINE':
      return 'neutral';
    default:
      return 'primary';
  }
}

function getDefaultSimulationConfig(sensor: SensorConfig): SimulationConfig {
  return {
    enabled: false,
    min: sensor.type === 'NUMERIQUE' ? 0 : undefined,
    max: sensor.type === 'NUMERIQUE' ? 100 : undefined,
    possibleValues: sensor.type === 'CHAINE' ? ['SIM_A', 'SIM_B'] : undefined,
  };
}

export function SensorCard({
  sensor,
  parameterId = '',
  onToggle,
  onParameterIdChange,
  onSimulationChange,
  onDelete,
}: SensorCardProps) {
  const [configExpanded, setConfigExpanded] = useState(false);

  const simulation = sensor.simulationConfig ?? getDefaultSimulationConfig(sensor);
  const isCustom = Boolean(sensor.isCustom);
  const isSimulated = isSimulatedSensor(sensor);
  const canToggle = isCustom || sensor.available || isSimulated;
  const isUnavailable = !sensor.available && !isSimulated;
  const hasConfigSection =
    sensor.enabled || isCustom || (!sensor.available && !isCustom);

  const lastValueText =
    sensor.lastValue != null
      ? formatSensorValue(sensor.lastValue, sensor.type, sensor.unit)
      : tr("Aucune lecture");

  const updateSimulation = (patch: Partial<SimulationConfig>) => {
    onSimulationChange(sensor.id, { ...simulation, ...patch });
  };

  const handleSimulationToggle = (enabled: boolean) => {
    updateSimulation({ enabled });
    haptics.light();
  };

  const handleToggle = () => {
    haptics.medium();
    onToggle(sensor.id);
  };

  const toggleConfigExpanded = () => {
    if (!hasConfigSection) {
      return;
    }
    haptics.light();
    setConfigExpanded((current) => !current);
  };

  const renderSimulationFields = () => {
    const numericErrors =
      sensor.type === 'NUMERIQUE'
        ? validateNumericRange(simulation.min ?? 0, simulation.max ?? 100)
        : {};

    const geoErrors =
      sensor.type === 'GEOSPATIAL'
        ? validateGeospatialBounds({
            latMin: simulation.latMin ?? DEFAULT_GEOSPATIAL_BOUNDS.latMin,
            latMax: simulation.latMax ?? DEFAULT_GEOSPATIAL_BOUNDS.latMax,
            lngMin: simulation.lngMin ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMin,
            lngMax: simulation.lngMax ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMax,
          })
        : {};

    const stringError =
      sensor.type === 'CHAINE' ? validateStringValues(simulation.possibleValues) : null;

    return (
      <View style={styles.simulationPanel}>
        {sensor.type === 'NUMERIQUE' ? (
          <View style={styles.simulationInputs}>
            <Input
              label={tr("Valeur min")}
              value={String(simulation.min ?? 0)}
              onChangeText={(text) => {
                const parsed = Number(text);
                updateSimulation({ min: Number.isNaN(parsed) ? 0 : parsed });
              }}
              keyboardType="numeric"
              error={numericErrors.min}
            />
            <Input
              label={tr("Valeur max")}
              value={String(simulation.max ?? 100)}
              onChangeText={(text) => {
                const parsed = Number(text);
                updateSimulation({ max: Number.isNaN(parsed) ? 100 : parsed });
              }}
              keyboardType="numeric"
              error={numericErrors.max}
            />
          </View>
        ) : null}

        {sensor.type === 'CHAINE' ? (
          <Input
            label={tr("Valeurs possibles (séparées par virgule)")}
            value={(simulation.possibleValues ?? []).join(', ')}
            onChangeText={(text) =>
              updateSimulation({
                possibleValues: text
                  .split(',')
                  .map((value) => value.trim())
                  .filter(Boolean),
              })
            }
            placeholder={tr("actif, inactif, maintenance")}
            autoCapitalize="none"
            autoCorrect={false}
            error={stringError ?? undefined}
          />
        ) : null}

        {sensor.type === 'GEOSPATIAL' ? (
          <View style={styles.simulationInputs}>
            <View style={styles.geoRow}>
              <Input
                label={tr("Lat min")}
                value={String(simulation.latMin ?? DEFAULT_GEOSPATIAL_BOUNDS.latMin)}
                onChangeText={(text) => updateSimulation({ latMin: Number(text) })}
                keyboardType="decimal-pad"
                error={geoErrors.latMin}
              />
              <Input
                label={tr("Lat max")}
                value={String(simulation.latMax ?? DEFAULT_GEOSPATIAL_BOUNDS.latMax)}
                onChangeText={(text) => updateSimulation({ latMax: Number(text) })}
                keyboardType="decimal-pad"
                error={geoErrors.latMax}
              />
            </View>
            <View style={styles.geoRow}>
              <Input
                label={tr("Lng min")}
                value={String(simulation.lngMin ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMin)}
                onChangeText={(text) => updateSimulation({ lngMin: Number(text) })}
                keyboardType="decimal-pad"
                error={geoErrors.lngMin}
              />
              <Input
                label={tr("Lng max")}
                value={String(simulation.lngMax ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMax)}
                onChangeText={(text) => updateSimulation({ lngMax: Number(text) })}
                keyboardType="decimal-pad"
                error={geoErrors.lngMax}
              />
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Card style={[styles.card, isUnavailable && styles.cardDisabled]} padding="md">
      <View style={styles.header}>
        <Pressable
          style={styles.nameRow}
          onPress={toggleConfigExpanded}
          disabled={!hasConfigSection}
          accessibilityRole="button"
          accessibilityState={{ expanded: configExpanded }}
        >
          <SensorIcon icon={sensor.icon} size={20} color={colors.primary} />
          <View style={styles.nameContent}>
            <Text style={[styles.name, isUnavailable && styles.textDisabled]}>{sensor.name}</Text>
            {sensor.enabled && sensor.lastValue != null ? (
              <Text style={styles.summaryValue} numberOfLines={1}>
                {lastValueText}
              </Text>
            ) : null}
          </View>
          {hasConfigSection ? (
            <Ionicons
              name={configExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.inkMuted}
            />
          ) : null}
        </Pressable>
        <Switch
          value={sensor.enabled}
          onValueChange={handleToggle}
          disabled={!canToggle}
          trackColor={{ false: colors.border, true: colors.primaryPale }}
          thumbColor={sensor.enabled ? colors.primary : colors.inkDisabled}
          testID={`sensor-toggle-${sensor.id}`}
        />
      </View>

      <Text style={[styles.description, isUnavailable && styles.textDisabled]}>
        {sensor.description}
        {!isCustom && isUnavailable ? tr(" (non disponible sur cet appareil)") : ''}
      </Text>

      <View style={styles.badges}>
        <Badge label={SENSOR_TYPE_LABELS[sensor.type]} variant={getTypeBadgeVariant(sensor.type)} />
        {isSimulated ? <SimulatedBadge /> : null}
      </View>

      {isSimulated ? (
        <Text style={styles.simulatedHint}>{tr(SIMULATED_BADGE_HINT)}</Text>
      ) : null}

      {configExpanded && hasConfigSection ? (
        <Animated.View
          entering={FadeInDown.duration(250)}
          exiting={FadeOutUp.duration(180)}
          style={styles.configSection}
        >
          {!sensor.available && !isCustom ? (
            <View style={styles.simulationSection}>
              <View style={styles.simulationToggleRow}>
                <Text style={styles.sectionLabel}>{tr("Mode simulation")}</Text>
                <Switch
                  value={isSimulated}
                  onValueChange={handleSimulationToggle}
                  trackColor={{ false: colors.border, true: colors.pauseLight }}
                  thumbColor={isSimulated ? colors.pause : colors.inkDisabled}
                  testID={`simulation-toggle-${sensor.id}`}
                />
              </View>
              {isSimulated ? renderSimulationFields() : null}
            </View>
          ) : null}

          {isCustom ? (
            <View style={styles.simulationSection}>
              <Text style={styles.sectionLabel}>{tr("Configuration des valeurs fictives")}</Text>
              {renderSimulationFields()}
            </View>
          ) : null}

          {sensor.enabled ? (
            <View style={styles.expanded}>
              <Input
                label={tr("ID paramètre Yowfencer")}
                value={parameterId}
                onChangeText={(text) => onParameterIdChange(sensor.id, text)}
                placeholder={tr("ex. param_position")}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.parameterInput}
              />

              <Text style={styles.sectionLabel}>{tr("Dernière valeur")}</Text>
              <Text style={styles.lastValue}>{lastValueText}</Text>
              {sensor.lastReadTime ? (
                <Text style={styles.lastReadTime}>{formatRelativeTime(sensor.lastReadTime)}</Text>
              ) : null}
            </View>
          ) : null}

          {isCustom && onDelete ? (
            <Button
              title={tr("Supprimer le capteur fictif")}
              variant="danger"
              onPress={() => onDelete(sensor.id)}
              style={styles.deleteButton}
            />
          ) : null}
        </Animated.View>
      ) : hasConfigSection ? (
        <Pressable onPress={toggleConfigExpanded} style={styles.expandHint}>
          <Text style={styles.expandHintText}>
            {sensor.enabled ? tr("Configurer fréquence et paramètres") : tr("Options avancées")}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.primary} />
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
  },
  cardDisabled: {
    opacity: 0.65,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  nameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginRight: spacing.sm,
  },
  nameContent: {
    flex: 1,
  },
  name: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
  },
  summaryValue: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    marginTop: 2,
    fontFamily: typography.fontFamily.mono,
  },
  description: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  textDisabled: {
    color: colors.inkDisabled,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  simulatedHint: {
    marginTop: spacing.sm,
    fontSize: typography.fontSize.xs,
    fontStyle: 'italic',
    color: colors.error,
  },
  configSection: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  simulationSection: {
    gap: spacing.sm,
  },
  simulationPanel: {
    backgroundColor: colors.primaryUltraLight,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  simulationToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simulationInputs: {
    gap: spacing.sm,
  },
  geoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  expanded: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.inkSecondary,
  },
  parameterInput: {
    marginTop: spacing.xs,
  },
  lastValue: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
    fontFamily: typography.fontFamily.mono,
  },
  lastReadTime: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
  },
  deleteButton: {
    marginTop: spacing.sm,
  },
  expandHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  expandHintText: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },
});

export default SensorCard;
