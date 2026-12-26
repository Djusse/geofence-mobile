import { tr } from '@/i18n';
import type { CreateCustomSensorInput, SensorConfig } from '@/types/sensor.types';
import {
  createCustomSensorId,
  getDefaultSimulationConfigForType,
  getIconForSensorType,
} from '@/utils/customSensors';

const SENSOR_CATALOG_TEMPLATE: Omit<SensorConfig, 'lastValue' | 'lastReadTime'>[] = [
  {
    id: 'gps_position',
    get name() { return tr("Position GPS"); },
    get description() { return tr("Coordonnées géographiques précises"); },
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
    get description() { return tr("Vitesse de déplacement"); },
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
    get description() { return tr("Altitude au-dessus du niveau de la mer"); },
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
    get description() { return tr("Direction de déplacement (0° = Nord)"); },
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
    get name() { return tr("Accélération"); },
    get description() { return tr("Force d'accélération sur 3 axes"); },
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
    get name() { return tr("Niveau de batterie"); },
    get description() { return tr("Pourcentage de charge restante"); },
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
    get name() { return tr("État de charge"); },
    get description() { return tr("État actuel de la charge"); },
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
    get name() { return tr("Type de connexion"); },
    get description() { return tr("Type de réseau actif"); },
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
  get custom() { return tr("Capteurs fictifs"); },
  location: 'Localisation',
  motion: 'Mouvement',
  get system() { return tr("Système"); },
};

export const CUSTOM_SENSOR_FREQUENCY_OPTIONS = [5, 10, 30, 60, 300] as const;

export const SENSOR_TYPE_LABELS: Record<SensorConfig['type'], string> = {
  get NUMERIQUE() { return tr("Numérique"); },
  get GEOSPATIAL() { return tr("Géospatial"); },
  get CHAINE() { return tr("Chaîne"); },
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
    description: tr("Capteur fictif — données simulées vers Yowfencer"),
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
