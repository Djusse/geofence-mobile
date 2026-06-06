import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { geofenceApi } from '@/services/api/geofence';
import {
  buildBatchPayload,
  readSensor,
  shouldIncludeSensor,
} from '@/services/sensors/sensorService';
import { useAppStore } from '@/store/appStore';
import { useLogStore } from '@/store/logStore';
import { useSensorStore } from '@/store/sensorStore';
import type { GeofenceBatchRequest } from '@/types/api.types';
import type { BatchSendResult } from '@/types/common.types';
import type { LogEntry } from '@/types/log.types';
import type { SensorConfig, SensorValue } from '@/types/sensor.types';
import { validateParameterUuid } from '@/utils/validators';

const lastSentAtBySensorId = new Map<string, Date>();

export function getMinimumActiveFrequency(sensors: SensorConfig[]): number | null {
  const activeSensors = sensors.filter((sensor) => sensor.enabled);
  if (activeSensors.length === 0) {
    return null;
  }

  return Math.min(...activeSensors.map((sensor) => sensor.frequencySeconds));
}

export function resetTransmissionTracking(): void {
  lastSentAtBySensorId.clear();
}

function createLogId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createLogEntry(
  result: BatchSendResult,
  payload: GeofenceBatchRequest,
): LogEntry {
  return {
    id: createLogId(),
    timestamp: new Date(),
    status: result.success ? 'success' : 'error',
    httpCode: result.httpCode,
    measureCount: result.measureCount,
    duration: result.duration,
    errorMessage: result.error,
    alertesDeclenchees: result.alertesDeclenchees,
    payload,
  };
}

function markSensorSent(sensorId: string, sentAt: Date): void {
  lastSentAtBySensorId.set(sensorId, sentAt);
}

function isValidParameterId(parametreId: string): boolean {
  if (MOCK_CONNECTIVITY_TEST) {
    return parametreId.trim().length > 0;
  }
  return validateParameterUuid(parametreId);
}

export async function runTransmissionCycle(): Promise<BatchSendResult | null> {
  const { isTransmitting, sendingLink, networkStatus } = useAppStore.getState();
  if (!isTransmitting || !sendingLink) {
    return null;
  }

  const { sensors, parameterMappings } = useSensorStore.getState();
  const now = new Date();
  const sensorsToSend = sensors.filter((sensor) =>
    shouldIncludeSensor(sensor, now, lastSentAtBySensorId.get(sensor.id)),
  );

  if (sensorsToSend.length === 0) {
    return null;
  }

  const measureInputs: Array<{
    sensor: SensorConfig;
    value: SensorValue;
    parametreId: string;
  }> = [];

  for (const sensor of sensorsToSend) {
    const parametreId = parameterMappings.get(sensor.id);
    if (!parametreId || !isValidParameterId(parametreId)) {
      continue;
    }

    const value = await readSensor(sensor);
    if (!value) {
      continue;
    }

    useSensorStore.getState().updateValue(sensor.id, value.value, value.timestamp);
    if (sensor.type === 'NUMERIQUE' && typeof value.value === 'number') {
      useSensorStore.getState().updateSparkline(sensor.id, value.value);
    }

    measureInputs.push({ sensor, value, parametreId });
  }

  if (measureInputs.length === 0) {
    return null;
  }

  const payload = buildBatchPayload(measureInputs, sendingLink);

  if (!networkStatus.connected) {
    const offlineResult: BatchSendResult = {
      success: false,
      httpCode: 0,
      duration: 0,
      error: 'Hors ligne — envoi reporté',
      category: 'network',
      measureCount: measureInputs.length,
      successCount: 0,
      sentSensorIds: [],
    };
    useAppStore.getState().recordError(offlineResult.error);
    useLogStore.getState().addLog(createLogEntry(offlineResult, payload));
    return offlineResult;
  }

  const result = await geofenceApi.sendBatch(sendingLink, payload);
  const sentAt = new Date();

  if (result.sentSensorIds.length > 0) {
    measureInputs
      .filter(({ sensor }) => result.sentSensorIds.includes(sensor.id))
      .forEach(({ sensor }) => markSensorSent(sensor.id, sentAt));
  }

  if (result.success) {
    useAppStore.getState().recordSuccess();
  } else {
    useAppStore.getState().recordError(result.error);
    if (result.fatal) {
      useAppStore.getState().stopTransmission();
    }
  }

  useLogStore.getState().addLog(createLogEntry(result, payload));

  return result;
}

export const transmissionService = {
  getMinimumActiveFrequency,
  resetTransmissionTracking,
  runTransmissionCycle,
};

export default transmissionService;
