import type { CreateCustomSensorInput, SensorConfig } from '@/types/sensor.types';
import {
  createCustomSensorId,
  getDefaultSimulationConfigForType,
  getIconForSensorType,
} from '@/utils/customSensors';

const SENSOR_CATALOG_TEMPLATE: Omit<SensorConfig, 'lastValue' | 'lastReadTime'>[] = [
  {
    id: 'gps_position',
    name: 'Position GPS',
    description: 'Coordonnées géographiques précises',
    icon: 'location',
    type: 'GEOSPATIAL',
    category: 'location',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 10,
    frequencyOptions: [5, 10, 30, 60, 300],
  },
  {
    id: 'gps_vitesse',
    name: 'Vitesse',
    description: 'Vitesse de déplacement',
    icon: 'speedometer',
    type: 'NUMERIQUE',
    unit: 'km/h',
    category: 'location',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 10,
    frequencyOptions: [5, 10, 30, 60],
  },
  {
    id: 'gps_altitude',
    name: 'Altitude',
    description: 'Altitude au-dessus du niveau de la mer',
    icon: 'trending-up',
    type: 'NUMERIQUE',
    unit: 'm',
    category: 'location',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 30,
    frequencyOptions: [10, 30, 60, 300],
  },
  {
    id: 'gps_cap',
    name: 'Cap / Direction',
    description: 'Direction de déplacement (0° = Nord)',
    icon: 'compass',
    type: 'NUMERIQUE',
    unit: '°',
    category: 'location',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 10,
    frequencyOptions: [5, 10, 30],
  },
  {
    id: 'accelerometre',
    name: 'Accélération',
    description: "Force d'accélération sur 3 axes",
    icon: 'pulse',
    type: 'NUMERIQUE',
    unit: 'm/s²',
    category: 'motion',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 30,
    frequencyOptions: [10, 30, 60],
  },
  {
    id: 'batterie',
    name: 'Niveau de batterie',
    description: 'Pourcentage de charge restante',
    icon: 'battery-charging',
    type: 'NUMERIQUE',
    unit: '%',
    category: 'system',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 300,
    frequencyOptions: [60, 300, 900, 1800],
  },
  {
    id: 'batterie_etat',
    name: 'État de charge',
    description: 'État actuel de la charge',
    icon: 'battery-half',
    type: 'CHAINE',
    category: 'system',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 60,
    frequencyOptions: [30, 60, 300],
  },
  {
    id: 'reseau_type',
    name: 'Type de connexion',
    description: 'Type de réseau actif',
    icon: 'wifi',
    type: 'CHAINE',
    category: 'system',
    platform: 'both',
    available: true,
    enabled: false,
    frequencySeconds: 60,
    frequencyOptions: [30, 60, 300],
  },
];

/** Catalogue immuable — disponibilité vérifiée au runtime via sensorAvailabilityService. */
export const SENSOR_CATALOG: ReadonlyArray<Omit<SensorConfig, 'lastValue' | 'lastReadTime'>> =
  SENSOR_CATALOG_TEMPLATE;

export const SENSOR_CATEGORY_ORDER = [
  'custom',
  'location',
  'motion',
  'system',
] as const;

export const SENSOR_CATEGORY_LABELS: Record<(typeof SENSOR_CATEGORY_ORDER)[number], string> = {
  custom: 'Capteurs fictifs',
  location: 'Localisation',
  motion: 'Mouvement',
  system: 'Système',
};

export const CUSTOM_SENSOR_FREQUENCY_OPTIONS = [5, 10, 30, 60, 300] as const;

export const SENSOR_TYPE_LABELS: Record<SensorConfig['type'], string> = {
  NUMERIQUE: 'Numérique',
  GEOSPATIAL: 'Géospatial',
  CHAINE: 'Chaîne',
};

/** Retourne une copie mutable du catalogue pour l'état applicatif. */
export function createDefaultSensors(): SensorConfig[] {
  return SENSOR_CATALOG.map((sensor) => ({ ...sensor }));
}

export function getSensorById(id: string): Omit<SensorConfig, 'lastValue' | 'lastReadTime'> | undefined {
  return SENSOR_CATALOG.find((sensor) => sensor.id === id);
}

export function getSensorsByCategory(category: SensorConfig['category']): typeof SENSOR_CATALOG {
  return SENSOR_CATALOG.filter((sensor) => sensor.category === category);
}

export function buildCustomSensor(input: CreateCustomSensorInput): SensorConfig {
  const simulationDefaults = getDefaultSimulationConfigForType(input.type);
  return {
    id: createCustomSensorId(),
    name: input.name.trim(),
    description: 'Capteur fictif — données simulées vers Yowfencer',
    icon: getIconForSensorType(input.type),
    type: input.type,
    unit: input.unit?.trim() || undefined,
    category: 'custom',
    platform: 'both',
    available: false,
    enabled: false,
    isCustom: true,
    frequencySeconds: input.frequencySeconds ?? 30,
    frequencyOptions: [...CUSTOM_SENSOR_FREQUENCY_OPTIONS],
    simulationConfig: {
      ...simulationDefaults,
      ...input.simulationConfig,
      enabled: true,
    },
  };
}
