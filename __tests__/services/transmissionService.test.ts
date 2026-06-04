import {
  getMinimumActiveFrequency,
  resetTransmissionTracking,
} from '@/services/transmission/transmissionService';
import type { SensorConfig } from '@/types/sensor.types';

function createSensor(overrides: Partial<SensorConfig>): SensorConfig {
  return {
    id: 'batterie',
    name: 'Batterie',
    description: 'Test',
    icon: 'battery',
    type: 'NUMERIQUE',
    category: 'system',
    platform: 'both',
    available: true,
    enabled: true,
    frequencySeconds: 60,
    frequencyOptions: [60],
    ...overrides,
  };
}

describe('transmissionService', () => {
  beforeEach(() => {
    resetTransmissionTracking();
  });

  it('returns minimum frequency among active sensors', () => {
    const sensors = [
      createSensor({ id: 'a', frequencySeconds: 300, enabled: true }),
      createSensor({ id: 'b', frequencySeconds: 10, enabled: true }),
      createSensor({ id: 'c', frequencySeconds: 30, enabled: false }),
    ];

    expect(getMinimumActiveFrequency(sensors)).toBe(10);
  });

  it('returns null when no active sensors', () => {
    const sensors = [createSensor({ enabled: false })];
    expect(getMinimumActiveFrequency(sensors)).toBeNull();
  });
});
