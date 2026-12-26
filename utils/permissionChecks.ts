import { tr } from '@/i18n';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { PermissionStatus } from 'expo-modules-core';
import { Platform } from 'react-native';

import {
  ALL_SENSOR_PERMISSIONS,
  type SensorPermissionType,
} from '@/utils/permissions';

export type PermissionCheckStatus = 'granted' | 'denied' | 'undetermined';

export const PERMISSION_LABELS: Record<SensorPermissionType, string> = {
  get location_foreground() { return tr("Localisation (premier plan)"); },
  get location_background() { return tr("Localisation (arrière-plan)"); },
  get motion() { return tr("Capteurs de mouvement"); },
  notifications: 'Notifications',
};

function mapPermissionStatus(status: PermissionStatus): PermissionCheckStatus {
  if (status === PermissionStatus.GRANTED) {
    return 'granted';
  }
  if (status === PermissionStatus.DENIED) {
    return 'denied';
  }
  return 'undetermined';
}

export async function checkLocationForegroundStatus(): Promise<PermissionCheckStatus> {
  const foreground = await Location.getForegroundPermissionsAsync();
  return mapPermissionStatus(foreground.status);
}

export async function checkLocationBackgroundStatus(): Promise<PermissionCheckStatus> {
  const foreground = await Location.getForegroundPermissionsAsync();
  if (foreground.status !== PermissionStatus.GRANTED) {
    return 'undetermined';
  }
  const background = await Location.getBackgroundPermissionsAsync();
  return mapPermissionStatus(background.status);
}

export async function checkMotionPermissionStatus(): Promise<PermissionCheckStatus> {
  const response = await Accelerometer.getPermissionsAsync();
  return mapPermissionStatus(response.status);
}

export async function checkNotificationPermissionStatus(): Promise<PermissionCheckStatus> {
  if (Platform.OS === 'web') {
    return 'undetermined';
  }

  try {
    const { areNotificationsSupported } = await import('@/utils/notificationsSupport');
    if (!areNotificationsSupported()) {
      return 'undetermined';
    }
    const Notifications = await import('expo-notifications');
    const response = await Notifications.getPermissionsAsync();
    return mapPermissionStatus(response.status);
  } catch {
    return 'undetermined';
  }
}

export async function checkPermissionByType(
  permission: SensorPermissionType,
): Promise<PermissionCheckStatus> {
  switch (permission) {
    case 'location_foreground':
      return checkLocationForegroundStatus();
    case 'location_background':
      return checkLocationBackgroundStatus();
    case 'motion':
      return checkMotionPermissionStatus();
    case 'notifications':
      return checkNotificationPermissionStatus();
    default:
      return 'granted';
  }
}

export async function getAllPermissionStatuses(): Promise<
  Record<SensorPermissionType, PermissionCheckStatus>
> {
  const entries = await Promise.all(
    ALL_SENSOR_PERMISSIONS.map(
      async (permission) =>
        [permission, await checkPermissionByType(permission)] as const,
    ),
  );
  return Object.fromEntries(entries) as Record<SensorPermissionType, PermissionCheckStatus>;
}

export function getPermissionStatusLabel(status: PermissionCheckStatus): string {
  switch (status) {
    case 'granted':
      return tr("Accordée");
    case 'denied':
      return tr("Refusée");
    default:
      return tr("Non demandée");
  }
}

export function getPermissionStatusVariant(
  status: PermissionCheckStatus,
): 'success' | 'error' | 'neutral' {
  switch (status) {
    case 'granted':
      return 'success';
    case 'denied':
      return 'error';
    default:
      return 'neutral';
  }
}
