import { createDefaultSensors } from '@/constants/sensors';
import { rangeFromLimits } from '@/services/sensors/simulationService';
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
import { BATTERY_STATES, mapBatteryState, mapNetworkType, NETWORK_TYPES } from '@/services/sensors/systemService';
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
    expect(mapBatteryState(BatteryState.UNPLUGGED, 0.6)).toBe('SUR_BATTERIE');
    expect(mapBatteryState(BatteryState.UNPLUGGED, 0.2)).toBe('FAIBLE');
    expect(mapBatteryState(BatteryState.UNPLUGGED)).toBe('SUR_BATTERIE');
    expect(mapBatteryState(BatteryState.FULL)).toBe('PLEINE');
    expect(mapBatteryState(BatteryState.UNKNOWN)).toBeNull();
  });

  it('maps network types', () => {
    expect(mapNetworkType(NetworkStateType.WIFI)).toBe('WIFI');
    expect(mapNetworkType(NetworkStateType.CELLULAR)).toBe('MOBILE');
    expect(mapNetworkType(NetworkStateType.NONE)).toBeNull();
  });

  // Copie volontaire de MOBILE_APP_SENSORS (site) : tout écart ferait refuser les mesures.
  it('uses the very words offered by the web form', () => {
    expect(BATTERY_STATES).toEqual(['EN_CHARGE', 'SUR_BATTERIE', 'PLEINE', 'FAIBLE']);
    expect(NETWORK_TYPES).toEqual(['WIFI', 'MOBILE']);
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

  it('picks a range around the alert limits', () => {
    expect(rangeFromLimits({ min: 200, max: 800 })).toEqual({ min: 140, max: 860 });
    expect(rangeFromLimits({ max: 45 })).toEqual({ min: 0, max: 49.5 });
    expect(rangeFromLimits({ min: 20 }, '%')).toEqual({ min: 12, max: 100 });
    expect(rangeFromLimits({ max: 100 }, '%')).toEqual({ min: 0, max: 100 });
    expect(rangeFromLimits({ min: 200 })).toEqual({ min: 180, max: 400 });
    expect(rangeFromLimits({ min: -25, max: -18 })).toEqual({ min: -25.7, max: -17.3 });
    expect(rangeFromLimits({ max: -18 })).toEqual({ min: -36, max: -16.2 });
    expect(rangeFromLimits({ min: 0 })).toEqual({ min: 0, max: 10 });
  });

  it('stays mostly inside the limits but crosses them sometimes', () => {
    const sensor: SensorConfig = { ...createDefaultSensors()[1], type: 'NUMERIQUE', isCustom: true,
      simulationConfig: { enabled: true, min: 140, max: 860 } };
    let outside = 0;
    for (let i = 0; i < 20000; i += 1) {
      const value = generateSimulatedValue(sensor) as number;
      sensor.lastValue = value;
      if (value < 200 || value > 800) outside += 1;
    }
    expect(outside / 20000).toBeGreaterThan(0.05);
    expect(outside / 20000).toBeLessThan(0.3);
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
