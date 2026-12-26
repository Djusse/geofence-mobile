import { tr } from '@/i18n';

export type SensorPermissionType =
  | 'location_foreground'
  | 'location_background'
  | 'motion'
  | 'notifications';

const LOCATION_SENSOR_IDS = new Set([
  'gps_position',
  'gps_vitesse',
  'gps_altitude',
  'gps_cap',
]);

const MOTION_SENSOR_IDS = new Set(['accelerometre']);

const PERMISSION_EXPLANATIONS: Record<SensorPermissionType, string> = {
  get location_foreground() { return tr("La localisation est nécessaire pour collecter la position GPS et la vitesse de déplacement."); },
  get location_background() { return tr("L'accès à la localisation en arrière-plan permet de continuer la transmission lorsque l'écran est éteint."); },
  get motion() { return tr("Les capteurs de mouvement sont utilisés pour mesurer l'accélération du téléphone."); },
  get notifications() { return tr("Les notifications locales vous alertent après plusieurs échecs d'envoi consécutifs."); },
};

export function getSensorPermissions(sensorId: string): SensorPermissionType[] {
  if (LOCATION_SENSOR_IDS.has(sensorId)) {
    return ['location_foreground', 'location_background'];
  }
  if (MOTION_SENSOR_IDS.has(sensorId)) {
    return ['motion'];
  }
  return [];
}

export function getPermissionExplanation(permission: SensorPermissionType): string {
  return PERMISSION_EXPLANATIONS[permission];
}

export function sensorRequiresPermissions(sensorId: string): boolean {
  return getSensorPermissions(sensorId).length > 0;
}

export const ALL_SENSOR_PERMISSIONS: SensorPermissionType[] = [
  'location_foreground',
  'location_background',
  'motion',
  'notifications',
];
