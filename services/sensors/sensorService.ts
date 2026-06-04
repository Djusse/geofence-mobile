import { buildAppareilInfo } from '@/services/api/geofence';
import { SIMULATION_FLAG_KEY } from '@/constants/config';
import type { GeofenceBatchRequest } from '@/types/api.types';
import type { SensorConfig, SensorValue, SensorValuePayload } from '@/types/sensor.types';
import { formatTimestamp } from '@/utils/formatters';

import { generateSimulatedValue } from './simulationService';
import * as gpsService from './gpsService';
import * as motionService from './motionService';
import * as systemService from './systemService';

export function shouldIncludeSensor(
  sensor: SensorConfig,
  now: Date,
  lastSentAt?: Date | null,
): boolean {
  if (!sensor.enabled) {
    return false;
  }

  if (!lastSentAt) {
    return true;
  }

  const elapsedSeconds = (now.getTime() - lastSentAt.getTime()) / 1000;
  return elapsedSeconds >= sensor.frequencySeconds;
}

export { generateSimulatedValue } from './simulationService';

async function readNativeSensorValue(sensor: SensorConfig): Promise<SensorValuePayload | null> {
  switch (sensor.id) {
    case 'gps_position':
      return gpsService.readPosition();
    case 'gps_vitesse':
      return gpsService.readSpeed();
    case 'gps_altitude':
      return gpsService.readAltitude();
    case 'gps_cap':
      return gpsService.readHeading();
    case 'accelerometre':
      return motionService.readAccelerometer();
    case 'batterie':
      return systemService.readBatteryLevel();
    case 'batterie_etat':
      return systemService.readBatteryState();
    case 'reseau_type':
      return systemService.readNetworkType();
    default:
      return null;
  }
}

export async function readSensor(sensor: SensorConfig): Promise<SensorValue | null> {
  const timestamp = new Date();

  if (sensor.isCustom || sensor.simulationConfig?.enabled) {
    const simulatedValue = generateSimulatedValue(sensor);
    if (simulatedValue == null) {
      return null;
    }

    return {
      sensorId: sensor.id,
      value: simulatedValue,
      timestamp,
      isSimulated: true,
    };
  }

  if (!sensor.available) {
    return null;
  }

  try {
    const value = await readNativeSensorValue(sensor);
    if (value == null) {
      return null;
    }

    return {
      sensorId: sensor.id,
      value,
      timestamp,
    };
  } catch {
    return null;
  }
}

export async function collectAllActiveSensors(
  sensors: SensorConfig[],
): Promise<SensorValue[]> {
  const activeSensors = sensors.filter((sensor) => sensor.enabled);

  const results = await Promise.allSettled(
    activeSensors.map((sensor) => readSensor(sensor)),
  );

  return results
    .filter(
      (result): result is PromiseFulfilledResult<SensorValue | null> =>
        result.status === 'fulfilled',
    )
    .map((result) => result.value)
    .filter((value): value is SensorValue => value !== null);
}

export interface BatchMeasureInput {
  sensor: SensorConfig;
  value: SensorValue;
  parametreId: string;
}

export function buildBatchPayload(
  measures: BatchMeasureInput[],
  _sendingLink?: string,
): GeofenceBatchRequest {
  return {
    timestamp: formatTimestamp(new Date()),
    appareil: buildAppareilInfo(),
    mesures: measures.map(({ sensor, value, parametreId }) => {
      const measure = {
        parametreId,
        capteurId: sensor.id,
        valeur: value.value,
        timestampCapture: formatTimestamp(value.timestamp),
      };

      if (value.isSimulated) {
        return { ...measure, [SIMULATION_FLAG_KEY]: true };
      }

      return measure;
    }),
  };
}

export const sensorService = {
  shouldIncludeSensor,
  generateSimulatedValue,
  readSensor,
  collectAllActiveSensors,
  buildBatchPayload,
};

export default sensorService;
