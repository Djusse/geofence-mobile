import { useEffect, useRef } from 'react';

import { readSensor } from '@/services/sensors/sensorService';
import { getMinimumActiveFrequency } from '@/services/transmission/transmissionService';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';

const GPS_SENSOR_IDS = new Set([
  'gps_position',
  'gps_vitesse',
  'gps_altitude',
  'gps_cap',
]);

export function useSensors() {
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const sensors = useSensorStore((state) => state.sensors);
  const activeSensorIds = useSensorStore((state) => state.activeSensorIds);
  const sensorsRef = useRef(sensors);
  const activeSensorIdsRef = useRef(activeSensorIds);

  useEffect(() => {
    sensorsRef.current = sensors;
    activeSensorIdsRef.current = activeSensorIds;
  }, [sensors, activeSensorIds]);

  useEffect(() => {
    if (!isTransmitting || activeSensorIds.length === 0) {
      return;
    }

    const minimumIntervalMs =
      (getMinimumActiveFrequency(sensorsRef.current) ?? 10) * 1000;

    async function collectNonGpsSensors() {
      const currentSensors = sensorsRef.current.filter((sensor) => sensor.enabled);
      const currentActiveIds = activeSensorIdsRef.current;

      for (const sensor of currentSensors) {
        if (GPS_SENSOR_IDS.has(sensor.id)) {
          continue;
        }

        const value = await readSensor(sensor);
        if (!value) {
          continue;
        }

        const { updateValue, updateSparkline } = useSensorStore.getState();
        updateValue(sensor.id, value.value, value.timestamp);

        if (sensor.type === 'NUMERIQUE' && typeof value.value === 'number') {
          updateSparkline(sensor.id, value.value);
        }
      }
    }

    void collectNonGpsSensors();
    const intervalId = setInterval(() => {
      void collectNonGpsSensors();
    }, minimumIntervalMs);

    return () => clearInterval(intervalId);
  }, [isTransmitting, activeSensorIds]);
}

export default useSensors;
