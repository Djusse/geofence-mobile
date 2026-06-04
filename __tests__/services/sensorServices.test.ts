import {
  buildBatchPayload,
  generateSimulatedValue,
  shouldIncludeSensor,
} from '@/services/sensors/sensorService';
import {
  calculateAccelMagnitude,
} from '@/services/sensors/motionService';
import {
  convertSpeedToKmh,
  transformGPSValue,
} from '@/services/sensors/gpsService';
import { mapBatteryState, mapNetworkType } from '@/services/sensors/systemService';
import { BatteryState } from 'expo-battery';
import { NetworkStateType } from 'expo-network';
import type { SensorConfig } from '@/types/sensor.types';

function createSensor(overrides: Partial<SensorConfig> = {}): SensorConfig {
  return {
    id: 'gps_position',
    name: 'Position GPS',
    description: 'Test',
    icon: 'location',
    type: 'GEOSPATIAL',
    category: 'location',
    platform: 'both',
    available: true,
    enabled: true,
    frequencySeconds: 10,
    frequencyOptions: [10],
    ...overrides,
  };
}

describe('gpsService transforms', () => {
  it('converts location to GeoJSON Point', () => {
    expect(transformGPSValue({ latitude: 3.8634, longitude: 11.5165 })).toEqual({
      type: 'Point',
      coordinates: [11.5165, 3.8634],
    });
  });

  it('converts speed from m/s to km/h', () => {
    expect(convertSpeedToKmh(10)).toBeCloseTo(36);
    expect(convertSpeedToKmh(0)).toBe(0);
    expect(convertSpeedToKmh(null)).toBe(0);
  });
});

describe('motionService transforms', () => {
  it('calculates acceleration magnitude in m/s² from g-force', () => {
    expect(calculateAccelMagnitude({ x: 0, y: 0, z: 1 }, true)).toBeCloseTo(9.80665, 2);
  });
});

describe('systemService maps', () => {
  it('maps battery states', () => {
    expect(mapBatteryState(BatteryState.CHARGING)).toBe('EN_CHARGE');
    expect(mapBatteryState(BatteryState.UNPLUGGED)).toBe('DECHARGE');
    expect(mapBatteryState(BatteryState.FULL)).toBe('PLEINE');
    expect(mapBatteryState(BatteryState.UNKNOWN)).toBe('INCONNUE');
  });

  it('maps network types', () => {
    expect(mapNetworkType(NetworkStateType.WIFI)).toBe('WIFI');
    expect(mapNetworkType(NetworkStateType.CELLULAR)).toBe('4G');
    expect(mapNetworkType(NetworkStateType.NONE)).toBe('AUCUNE');
  });
});

describe('sensorService', () => {
  it('includes sensor only when frequency elapsed', () => {
    const sensor = createSensor({ frequencySeconds: 60 });
    const now = new Date('2026-06-03T12:00:00Z');
    const lastSent = new Date('2026-06-03T11:59:30Z');

    expect(shouldIncludeSensor(sensor, now, lastSent)).toBe(false);
    expect(shouldIncludeSensor(sensor, now, new Date('2026-06-03T11:00:00Z'))).toBe(true);
  });

  it('generates simulated numeric values within bounds', () => {
    const sensor = createSensor({
      type: 'NUMERIQUE',
      simulationConfig: { enabled: true, min: 10, max: 20 },
    });

    for (let i = 0; i < 20; i += 1) {
      const value = generateSimulatedValue(sensor) as number;
      expect(value).toBeGreaterThanOrEqual(10);
      expect(value).toBeLessThanOrEqual(20);
    }
  });

  it('builds a valid batch payload', () => {
    const sensor = createSensor({ id: 'batterie', type: 'NUMERIQUE' });
    const timestamp = new Date('2026-06-03T12:00:00.000Z');
    const payload = buildBatchPayload([
      {
        sensor,
        parametreId: 'param_batterie',
        value: { sensorId: 'batterie', value: 87, timestamp },
      },
    ]);

    expect(payload.mesures).toHaveLength(1);
    expect(payload.mesures[0].parametreId).toBe('param_batterie');
    expect(payload.mesures[0].valeur).toBe(87);
    expect(payload.mesures[0].simulated).toBeUndefined();
    expect(payload.appareil.plateforme).toMatch(/^(ios|android)$/);
    expect(payload.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('adds simulated flag when measure is simulated', () => {
    const sensor = createSensor({
      id: 'batterie',
      type: 'NUMERIQUE',
      simulationConfig: { enabled: true, min: 0, max: 100 },
    });
    const timestamp = new Date('2026-06-03T12:00:00.000Z');
    const payload = buildBatchPayload([
      {
        sensor,
        parametreId: 'param_sim',
        value: { sensorId: 'batterie', value: 42, timestamp, isSimulated: true },
      },
    ]);

    expect(payload.mesures[0].simulated).toBe(true);
  });
});
