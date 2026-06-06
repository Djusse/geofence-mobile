import { getTransmittableSensors } from '@/services/transmission/transmissionService';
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
  it('includes all enabled sensors with valid parameter UUID', () => {
    const sensors = [
      createSensor({ id: 'a', enabled: true }),
      createSensor({ id: 'b', enabled: false }),
      createSensor({ id: 'c', enabled: true }),
    ];
    const mappings = new Map([
      ['a', '550e8400-e29b-41d4-a716-446655440001'],
      ['c', '550e8400-e29b-41d4-a716-446655440002'],
    ]);

    const result = getTransmittableSensors(sensors, mappings);

    expect(result.map((sensor) => sensor.id)).toEqual(['a', 'c']);
  });

  it('excludes sensors without valid parameter mapping', () => {
    const sensors = [createSensor({ id: 'a', enabled: true })];
    const mappings = new Map([['a', 'invalid-id']]);

    expect(getTransmittableSensors(sensors, mappings)).toEqual([]);
  });
});
