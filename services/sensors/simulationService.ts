import { DEFAULT_GEOSPATIAL_BOUNDS } from '@/utils/customSensors';
import type { SensorConfig, SensorValuePayload } from '@/types/sensor.types';

export function generateSimulatedValue(sensor: SensorConfig): SensorValuePayload | null {
  const config = sensor.simulationConfig;
  if (!config?.enabled && !sensor.isCustom) {
    return null;
  }

  if (sensor.type === 'NUMERIQUE') {
    const min = config?.min ?? 0;
    const max = config?.max ?? 100;
    const low = Math.min(min, max);
    const high = Math.max(min, max);
    return low + Math.random() * (high - low);
  }

  if (sensor.type === 'CHAINE') {
    const values = config?.possibleValues?.length ? config.possibleValues : ['SIM'];
    return values[Math.floor(Math.random() * values.length)];
  }

  if (sensor.type === 'GEOSPATIAL') {
    const latMin = config?.latMin ?? DEFAULT_GEOSPATIAL_BOUNDS.latMin;
    const latMax = config?.latMax ?? DEFAULT_GEOSPATIAL_BOUNDS.latMax;
    const lngMin = config?.lngMin ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMin;
    const lngMax = config?.lngMax ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMax;
    const latLow = Math.min(latMin, latMax);
    const latHigh = Math.max(latMin, latMax);
    const lngLow = Math.min(lngMin, lngMax);
    const lngHigh = Math.max(lngMin, lngMax);

    return {
      type: 'Point',
      coordinates: [
        lngLow + Math.random() * (lngHigh - lngLow),
        latLow + Math.random() * (latHigh - latLow),
      ],
    };
  }

  return null;
}
