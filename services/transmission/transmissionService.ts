import { tr } from '@/i18n';
import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { geofenceApi } from '@/services/api/geofence';
import { buildBatchPayload, readSensor } from '@/services/sensors/sensorService';
import { useAppStore } from '@/store/appStore';
import { useLogStore } from '@/store/logStore';
import { useSensorStore } from '@/store/sensorStore';
import type { GeofenceBatchRequest } from '@/types/api.types';
import type { BatchSendResult } from '@/types/common.types';
import type { LogEntry } from '@/types/log.types';
import type { SensorConfig, SensorValue } from '@/types/sensor.types';
import { validateParameterUuid } from '@/utils/validators';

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

function isValidParameterId(parametreId: string): boolean {
  if (MOCK_CONNECTIVITY_TEST) {
    return parametreId.trim().length > 0;
  }
  return validateParameterUuid(parametreId);
}

/** Capteurs actifs avec UUID paramètre valide, prêts pour un envoi groupé. */
export function getTransmittableSensors(
  sensors: SensorConfig[],
  parameterMappings: Map<string, string>,
): SensorConfig[] {
  return sensors.filter((sensor) => {
    if (!sensor.enabled) {
      return false;
    }
    const parametreId = parameterMappings.get(sensor.id);
    return Boolean(parametreId && isValidParameterId(parametreId));
  });
}

export function resetTransmissionTracking(): void {
  // Réservé pour compatibilité hooks — plus de suivi par capteur.
}

export async function runTransmissionCycle(): Promise<BatchSendResult | null> {
  const { isTransmitting, sendingLink, networkStatus } = useAppStore.getState();
  if (!isTransmitting || !sendingLink) {
    return null;
  }

  const { sensors, parameterMappings } = useSensorStore.getState();
  const sensorsToSend = getTransmittableSensors(sensors, parameterMappings);

  if (sensorsToSend.length === 0) {
    return null;
  }

  const measureInputs: Array<{
    sensor: SensorConfig;
    value: SensorValue;
    parametreId: string;
  }> = [];

  for (const sensor of sensorsToSend) {
    const parametreId = parameterMappings.get(sensor.id)!;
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
      error: tr("Hors ligne — envoi reporté"),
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
  getTransmittableSensors,
  resetTransmissionTracking,
  runTransmissionCycle,
};

export default transmissionService;
