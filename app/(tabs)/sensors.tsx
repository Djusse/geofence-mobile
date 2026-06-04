import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CreateFictiveSensorModal } from '@/components/sensors/CreateFictiveSensorModal';
import { SensorCard } from '@/components/sensors/SensorCard';
import { SensorCategoryHeader } from '@/components/sensors/SensorCategoryHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { MockModeBanner } from '@/components/common/MockModeBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SENSOR_CATEGORY_ORDER } from '@/constants/sensors';
import { colors, spacing, typography } from '@/constants/theme';
import { useBackgroundTask } from '@/hooks/useBackgroundTask';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { showToast } from '@/store/toastStore';
import type { CreateCustomSensorInput, SensorConfig } from '@/types/sensor.types';

export default function SensorsScreen() {
  const sensors = useSensorStore((state) => state.sensors);
  const parameterMappings = useSensorStore((state) => state.parameterMappings);
  const toggleSensor = useSensorStore((state) => state.toggleSensor);
  const setFrequency = useSensorStore((state) => state.setFrequency);
  const setParameterId = useSensorStore((state) => state.setParameterId);
  const setSimulationConfig = useSensorStore((state) => state.setSimulationConfig);
  const addCustomSensor = useSensorStore((state) => state.addCustomSensor);
  const removeCustomSensor = useSensorStore((state) => state.removeCustomSensor);

  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const stopTransmission = useAppStore((state) => state.stopTransmission);

  const { requestPermissionForSensor } = usePermissions();
  const { stop: stopBackground } = useBackgroundTask();

  const [paramChanged, setParamChanged] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const activeCount = sensors.filter((sensor) => sensor.enabled).length;

  const handleToggle = useCallback(
    async (id: string) => {
      const sensor = sensors.find((item) => item.id === id);
      if (!sensor) {
        return;
      }

      if (!sensor.enabled) {
        const skipPermissions = sensor.isCustom || (!sensor.available && sensor.simulationConfig?.enabled);
        if (!skipPermissions) {
          const granted = await requestPermissionForSensor(id);
          if (!granted) {
            Alert.alert(
              'Permission refusée',
              'Activez les permissions requises dans les paramètres système.',
            );
            return;
          }
        }

        if (sensor.isCustom) {
          const parametreId = parameterMappings.get(id)?.trim();
          if (!parametreId) {
            Alert.alert(
              'ID paramètre requis',
              'Configurez l\'ID paramètre Geofence avant d\'activer ce capteur fictif.',
            );
            return;
          }
        }
      }

      toggleSensor(id);
    },
    [sensors, parameterMappings, requestPermissionForSensor, toggleSensor],
  );

  const handleParameterIdChange = useCallback(
    async (sensorId: string, parameterId: string) => {
      setParameterId(sensorId, parameterId);
      setParamChanged(true);

      if (isTransmitting) {
        stopTransmission();
        await stopBackground();
        Alert.alert(
          'Transmission arrêtée',
          'La modification de l\'ID paramètre a arrêté la transmission en cours.',
        );
      }
    },
    [isTransmitting, setParameterId, stopBackground, stopTransmission],
  );

  const handleCreateCustomSensor = useCallback(
    (input: CreateCustomSensorInput) => {
      addCustomSensor(input);
      showToast(`Capteur « ${input.name.trim()} » créé`, 'success');
    },
    [addCustomSensor],
  );

  const handleDeleteCustomSensor = useCallback(
    (id: string) => {
      Alert.alert(
        'Supprimer le capteur fictif',
        'Cette action est irréversible.',
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Supprimer',
            style: 'destructive',
            onPress: () => removeCustomSensor(id),
          },
        ],
      );
    },
    [removeCustomSensor],
  );

  const sensorsByCategory = SENSOR_CATEGORY_ORDER.map((category) => ({
    category,
    items: sensors.filter((sensor) => sensor.category === category),
  }));

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Capteurs</Text>
          <Text style={styles.counter}>
            {activeCount} actif{activeCount > 1 ? 's' : ''} sur {sensors.length}
          </Text>
        </View>

        <Button
          title="Créer un capteur fictif"
          onPress={() => setCreateModalVisible(true)}
          style={styles.createButton}
        />

        <MockModeBanner />

        {paramChanged ? (
          <Badge label="ID paramètre mis à jour" variant="warning" style={styles.feedbackBadge} />
        ) : null}

        {sensorsByCategory.map(({ category, items }) =>
          items.length > 0 ? (
            <View key={category}>
              <SensorCategoryHeader category={category} />
              {category === 'custom' ? (
                <Text style={styles.customHint}>
                  Activez un capteur fictif pour envoyer des données simulées à Geofence.
                </Text>
              ) : null}
              {items.map((sensor: SensorConfig) => (
                <SensorCard
                  key={sensor.id}
                  sensor={sensor}
                  parameterId={parameterMappings.get(sensor.id) ?? ''}
                  onToggle={handleToggle}
                  onFrequencyChange={setFrequency}
                  onParameterIdChange={handleParameterIdChange}
                  onSimulationChange={setSimulationConfig}
                  onDelete={sensor.isCustom ? handleDeleteCustomSensor : undefined}
                />
              ))}
            </View>
          ) : category === 'custom' ? (
            <View key={category}>
              <SensorCategoryHeader category={category} />
              <EmptyState
                icon="add-circle-outline"
                title="Aucun capteur fictif"
                description="Créez un capteur fictif pour simuler des mesures et les envoyer à Geofence."
                actionLabel="Créer un capteur fictif"
                onAction={() => setCreateModalVisible(true)}
                style={styles.emptyCustom}
              />
            </View>
          ) : null,
        )}
      </ScrollView>

      <CreateFictiveSensorModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreate={handleCreateCustomSensor}
      />
    </>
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
  createButton: {
    marginBottom: spacing.md,
  },
  feedbackBadge: {
    marginBottom: spacing.sm,
  },
  customHint: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  emptyCustom: {
    paddingVertical: spacing.md,
  },
});
