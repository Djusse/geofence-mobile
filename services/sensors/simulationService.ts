import { DEFAULT_GEOSPATIAL_BOUNDS } from '@/utils/customSensors';
import type { SensorConfig, SensorValuePayload } from '@/types/sensor.types';

const MARGIN = 0.1;
const STEP = 0.15;

/**
 * Plage simulée autour des limites d'alerte : la valeur reste normale la plupart
 * du temps et dépasse un peu les limites de temps en temps, pour voir une alerte.
 */
export function rangeFromLimits(
  limits: { min?: number; max?: number },
  unit?: string,
): { min: number; max: number } {
  const { min: low, max: high } = limits;
  const percent = unit?.trim() === '%';
  // Une seule limite : l'autre bout est 0, 100 %, ou une distance comparable.
  const floor = low ?? ((high ?? 0) > 0 ? 0 : (high ?? 0) - Math.max(Math.abs(high ?? 0), 10));
  const ceiling =
    high ?? (percent && floor < 100 ? 100 : floor + Math.max(Math.abs(floor), 10));
  const margin = (ceiling - floor) * MARGIN;

  let min = low === undefined ? floor : low - margin;
  let max = high === undefined ? ceiling : high + margin;
  if (floor >= 0) min = Math.max(min, 0);
  if (percent) max = Math.min(max, Math.max(100, ceiling));
  const round = (value: number) => Number(value.toFixed(2));
  return { min: round(min), max: round(max) };
}

/** Avance par petits pas depuis la dernière valeur, sans sortir de la plage. */
function nextValue(low: number, high: number, last: unknown): number {
  const span = high - low;
  if (typeof last !== 'number' || last < low || last > high) {
    return low + span * (0.25 + Math.random() * 0.5);
  }
  const next = last + (Math.random() * 2 - 1) * span * STEP;
  const bounced = next < low ? 2 * low - next : next > high ? 2 * high - next : next;
  return Math.min(high, Math.max(low, bounced));
}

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
    return nextValue(low, high, sensor.lastValue);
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
