import type { SensorType, SimulationConfig } from '@/types/sensor.types';

export const DEFAULT_GEOSPATIAL_BOUNDS = {
  latMin: 3.8634,
  latMax: 3.8734,
  lngMin: 11.5165,
  lngMax: 11.5265,
} as const;

export function getDefaultSimulationConfigForType(type: SensorType): SimulationConfig {
  switch (type) {
    case 'NUMERIQUE':
      return { enabled: true, min: 0, max: 100 };
    case 'CHAINE':
      return { enabled: true, possibleValues: ['valeur_a', 'valeur_b', 'valeur_c'] };
    case 'GEOSPATIAL':
      return { enabled: true, ...DEFAULT_GEOSPATIAL_BOUNDS };
    default:
      return { enabled: true };
  }
}

export function getIconForSensorType(type: SensorType): string {
  switch (type) {
    case 'GEOSPATIAL':
      return 'location';
    case 'CHAINE':
      return 'wifi';
    case 'NUMERIQUE':
    default:
      return 'pulse';
  }
}

export function createCustomSensorId(): string {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
