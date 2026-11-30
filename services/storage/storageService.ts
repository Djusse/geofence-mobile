import * as SecureStore from 'expo-secure-store';

import type { SensorConfig, SimulationConfig, SensorType } from '@/types/sensor.types';

const KEYS = {
  sendingLink: 'geofence_lien_envoi',
  parameterMappings: 'geofence_parameter_mappings',
  sensorConfigs: 'geofence_capteurs_config',
  customSensors: 'geofence_custom_sensors',
  appPreferences: 'geofence_app_preferences',
} as const;

export interface PersistedCustomSensor {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: SensorType;
  unit?: string;
  enabled: boolean;
  frequencySeconds: number;
  simulationConfig: SimulationConfig;
}

export interface PersistedSensorConfig {
  id: string;
  enabled: boolean;
  frequencySeconds: number;
  simulationConfig?: SimulationConfig;
}

export interface AppPreferences {
  isConfigured: boolean;
  autoRestart: boolean;
  notificationsEnabled: boolean;
  wasTransmitting?: boolean;
  /** Intervalle entre deux envois groupés (secondes). */
  transmissionIntervalSeconds?: number;
  /**
   * L6 — vrai quand l'intervalle a été imposé par un QR de configuration.
   * Il devient alors non modifiable localement, y compris après redémarrage.
   */
  transmissionIntervalLockedByQr?: boolean;
}

const DEFAULT_APP_PREFERENCES: AppPreferences = {
  isConfigured: false,
  autoRestart: false,
  notificationsEnabled: true,
};

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

async function deleteKey(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore SecureStore errors on delete
  }
}

export async function saveSendingLink(link: string): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(KEYS.sendingLink, link);
    return true;
  } catch {
    return false;
  }
}

export async function getSendingLink(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEYS.sendingLink);
  } catch {
    return null;
  }
}

export async function deleteSendingLink(): Promise<void> {
  await deleteKey(KEYS.sendingLink);
}

export async function saveParameterMappings(
  mappings: Record<string, string>,
): Promise<boolean> {
  return writeJson(KEYS.parameterMappings, mappings);
}

export async function getParameterMappings(): Promise<Record<string, string> | null> {
  return readJson<Record<string, string>>(KEYS.parameterMappings);
}

export async function saveSensorConfigs(configs: PersistedSensorConfig[]): Promise<boolean> {
  return writeJson(KEYS.sensorConfigs, configs);
}

export async function getSensorConfigs(): Promise<PersistedSensorConfig[] | null> {
  return readJson<PersistedSensorConfig[]>(KEYS.sensorConfigs);
}

export async function saveCustomSensors(sensors: PersistedCustomSensor[]): Promise<boolean> {
  return writeJson(KEYS.customSensors, sensors);
}

export async function getCustomSensors(): Promise<PersistedCustomSensor[] | null> {
  return readJson<PersistedCustomSensor[]>(KEYS.customSensors);
}

export async function saveAppPreferences(preferences: AppPreferences): Promise<boolean> {
  return writeJson(KEYS.appPreferences, preferences);
}

export async function getAppPreferences(): Promise<AppPreferences | null> {
  const stored = await readJson<AppPreferences>(KEYS.appPreferences);
  return stored ? { ...DEFAULT_APP_PREFERENCES, ...stored } : null;
}

export async function clearAll(): Promise<void> {
  await Promise.all(Object.values(KEYS).map((key) => deleteKey(key)));
}

export const storageService = {
  saveSendingLink,
  getSendingLink,
  deleteSendingLink,
  saveParameterMappings,
  getParameterMappings,
  saveSensorConfigs,
  getSensorConfigs,
  saveCustomSensors,
  getCustomSensors,
  saveAppPreferences,
  getAppPreferences,
  clearAll,
};

export default storageService;
