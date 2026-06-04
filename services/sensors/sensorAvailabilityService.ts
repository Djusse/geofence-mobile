import * as Battery from 'expo-battery';
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

import { SENSOR_CATALOG } from '@/constants/sensors';

import { isGpsAvailable } from './gpsService';

export const GPS_SENSOR_IDS = new Set([
  'gps_position',
  'gps_vitesse',
  'gps_altitude',
  'gps_cap',
]);

export async function probeSensorAvailability(sensorId: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return sensorId === 'reseau_type';
  }

  if (GPS_SENSOR_IDS.has(sensorId)) {
    return isGpsAvailable();
  }

  if (sensorId === 'accelerometre') {
    try {
      return await Accelerometer.isAvailableAsync();
    } catch {
      return false;
    }
  }

  if (sensorId === 'batterie' || sensorId === 'batterie_etat') {
    try {
      const level = await Battery.getBatteryLevelAsync();
      return level >= 0;
    } catch {
      return false;
    }
  }

  if (sensorId === 'reseau_type') {
    return true;
  }

  return false;
}

export async function probeAllCatalogSensors(): Promise<Record<string, boolean>> {
  const entries = await Promise.all(
    SENSOR_CATALOG.map(
      async (sensor) => [sensor.id, await probeSensorAvailability(sensor.id)] as const,
    ),
  );
  return Object.fromEntries(entries);
}

export const sensorAvailabilityService = {
  probeSensorAvailability,
  probeAllCatalogSensors,
  GPS_SENSOR_IDS,
};

export default sensorAvailabilityService;
