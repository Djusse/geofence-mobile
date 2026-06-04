import fc from 'fast-check';

import {
  buildBatchPayload,
  generateSimulatedValue,
  shouldIncludeSensor,
} from '@/services/sensors/sensorService';
import { calculateAccelMagnitude } from '@/services/sensors/motionService';
import {
  convertSpeedToKmh,
  transformGPSValue,
} from '@/services/sensors/gpsService';
import type { SensorConfig } from '@/types/sensor.types';

function createSensor(overrides: Partial<SensorConfig> = {}): SensorConfig {
  return {
    id: 'gps_position',
    name: 'Test',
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

function isValidIso8601(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

describe('Property: Sensor Transformation Preserves Type', () => {
  it('GPS coordinates always produce valid GeoJSON Point', () => {
    fc.assert(
      fc.property(
        fc.record({
          latitude: fc.double({ min: -90, max: 90, noNaN: true }),
          longitude: fc.double({ min: -180, max: 180, noNaN: true }),
        }),
        ({ latitude, longitude }) => {
          const result = transformGPSValue({ latitude, longitude });
          return (
            result.type === 'Point' &&
            result.coordinates[0] === longitude &&
            result.coordinates[1] === latitude
          );
        },
      ),
    );
  });

  it('speed conversion m/s → km/h is non-negative for non-negative inputs', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 200, noNaN: true }), (mps) => convertSpeedToKmh(mps) >= 0),
    );
  });

  it('acceleration magnitude is always non-negative', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.double({ noNaN: true }),
          y: fc.double({ noNaN: true }),
          z: fc.double({ noNaN: true }),
        }),
        ({ x, y, z }) => calculateAccelMagnitude({ x, y, z }) >= 0,
      ),
    );
  });
});

describe('Property: Batch Includes Only Elapsed Sensors', () => {
  it('includes sensor iff enabled and frequency elapsed', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1800 }),
        fc.integer({ min: 0, max: 7200 }),
        fc.boolean(),
        (frequencySeconds, elapsedSeconds, enabled) => {
          const sensor = createSensor({ frequencySeconds, enabled });
          const now = new Date('2026-06-03T12:00:00.000Z');
          const lastSent = new Date(now.getTime() - elapsedSeconds * 1000);
          const included = shouldIncludeSensor(sensor, now, lastSent);

          if (!enabled) {
            return included === false;
          }
          return included === elapsedSeconds >= frequencySeconds;
        },
      ),
    );
  });

  it('includes enabled sensor when never sent before', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1800 }), (frequencySeconds) => {
        const sensor = createSensor({ frequencySeconds, enabled: true });
        return shouldIncludeSensor(sensor, new Date(), null) === true;
      }),
    );
  });
});

describe('Property: Simulation Values Respect Configured Bounds', () => {
  it('numeric values stay within min/max', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        const min = Math.min(a, b);
        const max = Math.max(a, b);
        const sensor = createSensor({
          type: 'NUMERIQUE',
          simulationConfig: { enabled: true, min, max },
        });

        for (let i = 0; i < 30; i += 1) {
          const value = generateSimulatedValue(sensor) as number;
          if (value < min || value > max) {
            return false;
          }
        }
        return true;
      }),
    );
  });

  it('string values belong to configured set', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 8 }), { minLength: 1, maxLength: 5 }),
        (possibleValues) => {
          const sensor = createSensor({
            type: 'CHAINE',
            simulationConfig: { enabled: true, possibleValues },
          });

          for (let i = 0; i < 30; i += 1) {
            const value = generateSimulatedValue(sensor) as string;
            if (!possibleValues.includes(value)) {
              return false;
            }
          }
          return true;
        },
      ),
    );
  });
});

describe('Property: Batch Payload Matches API Schema', () => {
  it('payload has required fields and valid types', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            sensorId: fc.constantFrom('batterie', 'batterie_etat', 'gps_position'),
            parametreId: fc
              .array(fc.constantFrom('a', 'b', 'c', '_'), { minLength: 1, maxLength: 12 })
              .map((chars) => chars.join('')),
            numericValue: fc.integer({ min: 0, max: 100 }),
            isSimulated: fc.boolean(),
          }),
          { minLength: 1, maxLength: 8 },
        ),
        (entries) => {
          const measures = entries.map((entry) => {
            const isGeo = entry.sensorId === 'gps_position';
            const sensor = createSensor({
              id: entry.sensorId,
              type: isGeo ? 'GEOSPATIAL' : entry.sensorId === 'batterie_etat' ? 'CHAINE' : 'NUMERIQUE',
            });
            const timestamp = new Date('2026-06-03T12:00:00.000Z');
            const value = isGeo
              ? {
                  type: 'Point' as const,
                  coordinates: [11.5, 3.86] as [number, number],
                }
              : entry.sensorId === 'batterie_etat'
                ? 'EN_CHARGE'
                : entry.numericValue;

            return {
              sensor,
              parametreId: entry.parametreId,
              value: {
                sensorId: entry.sensorId,
                value,
                timestamp,
                isSimulated: entry.isSimulated,
              },
            };
          });

          const payload = buildBatchPayload(measures);

          if (!isValidIso8601(payload.timestamp)) {
            return false;
          }
          if (!payload.appareil.plateforme || !payload.appareil.version) {
            return false;
          }

          return payload.mesures.every((measure, index) => {
            const source = entries[index];
            const hasRequiredFields =
              typeof measure.parametreId === 'string' &&
              typeof measure.capteurId === 'string' &&
              (typeof measure.valeur === 'number' ||
                typeof measure.valeur === 'string' ||
                (typeof measure.valeur === 'object' &&
                  measure.valeur !== null &&
                  measure.valeur.type === 'Point')) &&
              isValidIso8601(measure.timestampCapture);

            const simulatedOk = source.isSimulated
              ? measure.simulated === true
              : measure.simulated === undefined;

            return hasRequiredFields && simulatedOk;
          });
        },
      ),
    );
  });
});
