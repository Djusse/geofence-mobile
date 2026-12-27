import type { GeoJSONPoint } from './api.types';

export type SensorType = 'NUMERIQUE' | 'GEOSPATIAL' | 'CHAINE';

export type SensorCategory = 'location' | 'motion' | 'system' | 'custom';

export type SensorPlatform = 'both' | 'ios' | 'android';

export interface SimulationConfig {
  enabled: boolean;
  min?: number;
  max?: number;
  /** Limites d'alerte reçues du QR : `min` et `max` en découlent. */
  limits?: { min?: number; max?: number };
  possibleValues?: string[];
  latMin?: number;
  latMax?: number;
  lngMin?: number;
  lngMax?: number;
}

export interface CreateCustomSensorInput {
  name: string;
  type: SensorType;
  parametreId: string;
  unit?: string;
  frequencySeconds?: number;
  simulationConfig?: Partial<SimulationConfig>;
}

export interface SensorConfig {
  id: string;
  name: string;
  /** Nom donné à la mesure sur Yowfencer ; remplace `name` à l'écran. */
  label?: string;
  description: string;
  icon: string;
  type: SensorType;
  unit?: string;
  enabled: boolean;
  available: boolean;
  frequencySeconds: number;
  frequencyOptions: number[];
  platform: SensorPlatform;
  category: SensorCategory;
  lastValue?: SensorValuePayload;
  lastReadTime?: Date;
  simulationConfig?: SimulationConfig;
  isCustom?: boolean;
}

export type SensorValuePayload = number | string | GeoJSONPoint;

export interface SensorValue {
  sensorId: string;
  value: SensorValuePayload;
  timestamp: Date;
  isSimulated?: boolean;
}
