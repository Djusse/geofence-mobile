import { create } from 'zustand';

import { SPARKLINE_MAX_POINTS } from '@/constants/config';
import { buildCustomSensor, createDefaultSensors } from '@/constants/sensors';
import {
  storageService,
  type PersistedCustomSensor,
} from '@/services/storage/storageService';
import { probeAllCatalogSensors } from '@/services/sensors/sensorAvailabilityService';
import type {
  CreateCustomSensorInput,
  SensorConfig,
  SensorValue,
  SensorValuePayload,
  SimulationConfig,
} from '@/types/sensor.types';

interface SensorStoreState {
  sensors: SensorConfig[];
  activeSensorIds: string[];
  values: Map<string, SensorValue>;
  parameterMappings: Map<string, string>;
  sparklineData: Map<string, number[]>;
  toggleSensor: (id: string) => void;
  /** @deprecated L'intervalle d'envoi est global (Réglages). Conservé pour persistance legacy. */
  setFrequency: (id: string, seconds: number) => void;
  setParameterId: (sensorId: string, parametreId: string) => void;
  updateValue: (id: string, value: SensorValuePayload, timestamp?: Date) => void;
  updateSparkline: (id: string, value: number) => void;
  setAvailability: (id: string, available: boolean) => void;
  refreshCatalogAvailability: () => Promise<void>;
  setSimulationConfig: (id: string, simulationConfig: SimulationConfig) => void;
  addCustomSensor: (input: CreateCustomSensorInput) => SensorConfig;
  updateCustomSensor: (id: string, updates: Partial<Pick<SensorConfig, 'name' | 'unit' | 'frequencySeconds' | 'simulationConfig'>>) => void;
  removeCustomSensor: (id: string) => void;
  loadFromStorage: () => Promise<void>;
  persistToStorage: () => Promise<void>;
  resetSensors: () => void;
}

function computeActiveSensorIds(sensors: SensorConfig[]): string[] {
  return sensors.filter((sensor) => sensor.enabled).map((sensor) => sensor.id);
}

function recordToMap(record: Record<string, string>): Map<string, string> {
  return new Map(Object.entries(record));
}

function mapToRecord(map: Map<string, string>): Record<string, string> {
  return Object.fromEntries(map.entries());
}

function toPersistedCustomSensor(sensor: SensorConfig): PersistedCustomSensor {
  return {
    id: sensor.id,
    name: sensor.name,
    description: sensor.description,
    icon: sensor.icon,
    type: sensor.type,
    unit: sensor.unit,
    enabled: sensor.enabled,
    frequencySeconds: sensor.frequencySeconds,
    simulationConfig: sensor.simulationConfig ?? { enabled: true },
  };
}

function fromPersistedCustomSensor(saved: PersistedCustomSensor): SensorConfig {
  return {
    ...saved,
    category: 'custom',
    platform: 'both',
    available: false,
    isCustom: true,
    frequencyOptions: [5, 10, 30, 60, 300],
    simulationConfig: { ...saved.simulationConfig, enabled: true },
  };
}

function applyPersistedConfigs(
  sensors: SensorConfig[],
  persisted: Awaited<ReturnType<typeof storageService.getSensorConfigs>>,
): SensorConfig[] {
  if (!persisted?.length) {
    return sensors;
  }

  const persistedById = new Map(
    persisted.filter((config) => !config.id.startsWith('custom_')).map((config) => [config.id, config]),
  );

  return sensors.map((sensor) => {
    const saved = persistedById.get(sensor.id);
    if (!saved) {
      return sensor;
    }

    return {
      ...sensor,
      enabled: saved.enabled,
      frequencySeconds: saved.frequencySeconds,
      simulationConfig: saved.simulationConfig,
    };
  });
}

function createInitialState(): Pick<
  SensorStoreState,
  'sensors' | 'activeSensorIds' | 'values' | 'parameterMappings' | 'sparklineData'
> {
  const sensors = createDefaultSensors();
  return {
    sensors,
    activeSensorIds: computeActiveSensorIds(sensors),
    values: new Map(),
    parameterMappings: new Map(),
    sparklineData: new Map(),
  };
}

export const useSensorStore = create<SensorStoreState>((set, get) => ({
  ...createInitialState(),

  toggleSensor: (id) => {
    set((state) => {
      const sensors = state.sensors.map((sensor) =>
        sensor.id === id ? { ...sensor, enabled: !sensor.enabled } : sensor,
      );
      return {
        sensors,
        activeSensorIds: computeActiveSensorIds(sensors),
      };
    });
    void get().persistToStorage();
  },

  setFrequency: (id, seconds) => {
    set((state) => ({
      sensors: state.sensors.map((sensor) =>
        sensor.id === id ? { ...sensor, frequencySeconds: seconds } : sensor,
      ),
    }));
    void get().persistToStorage();
  },

  setParameterId: (sensorId, parametreId) => {
    set((state) => {
      const parameterMappings = new Map(state.parameterMappings);
      parameterMappings.set(sensorId, parametreId);
      return { parameterMappings };
    });
    void get().persistToStorage();
  },

  updateValue: (id, value, timestamp = new Date()) => {
    set((state) => {
      const values = new Map(state.values);
      values.set(id, { sensorId: id, value, timestamp });

      const sensors = state.sensors.map((sensor) =>
        sensor.id === id
          ? { ...sensor, lastValue: value, lastReadTime: timestamp }
          : sensor,
      );

      return { values, sensors };
    });
  },

  updateSparkline: (id, value) => {
    set((state) => {
      const sparklineData = new Map(state.sparklineData);
      const current = sparklineData.get(id) ?? [];
      const next = [...current, value].slice(-SPARKLINE_MAX_POINTS);
      sparklineData.set(id, next);
      return { sparklineData };
    });
  },

  setAvailability: (id, available) => {
    set((state) => {
      const sensors = state.sensors.map((sensor) => {
        if (sensor.id !== id) {
          return sensor;
        }
        return {
          ...sensor,
          available,
          enabled: available || sensor.simulationConfig?.enabled ? sensor.enabled : false,
        };
      });
      return {
        sensors,
        activeSensorIds: computeActiveSensorIds(sensors),
      };
    });
  },

  refreshCatalogAvailability: async () => {
    const availability = await probeAllCatalogSensors();
    for (const [id, available] of Object.entries(availability)) {
      get().setAvailability(id, available);
    }
  },

  setSimulationConfig: (id, simulationConfig) => {
    set((state) => {
      const sensors = state.sensors.map((sensor) => {
        if (sensor.id !== id) {
          return sensor;
        }
        const nextConfig = sensor.isCustom
          ? { ...simulationConfig, enabled: true }
          : simulationConfig;
        return {
          ...sensor,
          simulationConfig: nextConfig,
          enabled: sensor.isCustom
            ? sensor.enabled
            : simulationConfig.enabled
              ? sensor.enabled
              : sensor.available
                ? sensor.enabled
                : false,
        };
      });
      return {
        sensors,
        activeSensorIds: computeActiveSensorIds(sensors),
      };
    });
    void get().persistToStorage();
  },

  addCustomSensor: (input) => {
    const sensor = buildCustomSensor(input);
    set((state) => {
      const parameterMappings = new Map(state.parameterMappings);
      parameterMappings.set(sensor.id, input.parametreId.trim());
      const sensors = [...state.sensors, sensor];
      return {
        sensors,
        activeSensorIds: computeActiveSensorIds(sensors),
        parameterMappings,
      };
    });
    void get().persistToStorage();
    return sensor;
  },

  updateCustomSensor: (id, updates) => {
    set((state) => ({
      sensors: state.sensors.map((sensor) => {
        if (sensor.id !== id || !sensor.isCustom) {
          return sensor;
        }
        return {
          ...sensor,
          ...updates,
          simulationConfig: updates.simulationConfig
            ? { ...updates.simulationConfig, enabled: true }
            : sensor.simulationConfig,
        };
      }),
    }));
    void get().persistToStorage();
  },

  removeCustomSensor: (id) => {
    set((state) => {
      const parameterMappings = new Map(state.parameterMappings);
      parameterMappings.delete(id);
      const values = new Map(state.values);
      values.delete(id);
      const sparklineData = new Map(state.sparklineData);
      sparklineData.delete(id);
      const sensors = state.sensors.filter((sensor) => sensor.id !== id);
      return {
        sensors,
        activeSensorIds: computeActiveSensorIds(sensors),
        parameterMappings,
        values,
        sparklineData,
      };
    });
    void get().persistToStorage();
  },

  loadFromStorage: async () => {
    const [persistedSensors, persistedCustom, persistedMappings] = await Promise.all([
      storageService.getSensorConfigs(),
      storageService.getCustomSensors(),
      storageService.getParameterMappings(),
    ]);

    const catalogSensors = applyPersistedConfigs(createDefaultSensors(), persistedSensors);
    const customSensors = (persistedCustom ?? []).map(fromPersistedCustomSensor);
    const sensors = [...catalogSensors, ...customSensors];

    set({
      sensors,
      activeSensorIds: computeActiveSensorIds(sensors),
      parameterMappings: persistedMappings ? recordToMap(persistedMappings) : new Map(),
      values: new Map(),
      sparklineData: new Map(),
    });
  },

  persistToStorage: async () => {
    const { sensors, parameterMappings } = get();
    const catalogSensors = sensors.filter((sensor) => !sensor.isCustom);
    const customSensors = sensors.filter((sensor) => sensor.isCustom);

    await Promise.all([
      storageService.saveSensorConfigs(
        catalogSensors.map(({ id, enabled, frequencySeconds, simulationConfig }) => ({
          id,
          enabled,
          frequencySeconds,
          simulationConfig,
        })),
      ),
      storageService.saveCustomSensors(customSensors.map(toPersistedCustomSensor)),
      storageService.saveParameterMappings(mapToRecord(parameterMappings)),
    ]);
  },

  resetSensors: () => {
    set(createInitialState());
  },
}));

export function resetSensorStore(): void {
  useSensorStore.setState(createInitialState());
}
