import { useCallback } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { PermissionStatus } from 'expo-modules-core';

import {
  checkPermissionByType,
  type PermissionCheckStatus,
} from '@/utils/permissionChecks';
import {
  getPermissionExplanation,
  getSensorPermissions,
  type SensorPermissionType,
} from '@/utils/permissions';

export type { PermissionCheckStatus };

function showSettingsAlert(title: string, message: string): void {
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Ouvrir paramètres', onPress: () => Linking.openSettings() },
  ]);
}

async function confirmPermission(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Permission requise', message, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Continuer', onPress: () => resolve(true) },
    ]);
  });
}

async function requestLocationPermissions(): Promise<boolean> {
  const Location = await import('expo-location');

  const proceed = await confirmPermission(getPermissionExplanation('location_foreground'));
  if (!proceed) {
    return false;
  }

  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== PermissionStatus.GRANTED) {
    showSettingsAlert(
      'Localisation refusée',
      'Autorisez la localisation dans les paramètres pour activer les capteurs GPS.',
    );
    return false;
  }

  const proceedBackground = await confirmPermission(
    getPermissionExplanation('location_background'),
  );
  if (!proceedBackground) {
    Alert.alert(
      'Localisation limitée',
      'Sans accès « Toujours », le GPS ne fonctionnera qu\'au premier plan.',
    );
    return true;
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== PermissionStatus.GRANTED) {
    Alert.alert(
      'Localisation limitée',
      'Seul l\'accès « Lors de l\'utilisation » a été accordé. Le GPS ne fonctionnera pas en arrière-plan.',
    );
  }

  return true;
}

async function requestMotionPermission(): Promise<boolean> {
  const { Accelerometer } = await import('expo-sensors');

  const proceed = await confirmPermission(getPermissionExplanation('motion'));
  if (!proceed) {
    return false;
  }

  const response = await Accelerometer.requestPermissionsAsync();
  if (response.status !== PermissionStatus.GRANTED) {
    showSettingsAlert(
      'Capteurs de mouvement refusés',
      'Autorisez l\'accès aux capteurs de mouvement dans les paramètres.',
    );
    return false;
  }

  return true;
}

async function requestPermissionByType(permission: SensorPermissionType): Promise<boolean> {
  switch (permission) {
    case 'location_foreground':
    case 'location_background':
      return requestLocationPermissions();
    case 'motion':
      return requestMotionPermission();
    default:
      return true;
  }
}

export function usePermissions() {
  const checkPermissionStatus = useCallback(
    async (sensorId: string): Promise<PermissionCheckStatus> => {
      const permissions = getSensorPermissions(sensorId);
      if (permissions.length === 0) {
        return 'granted';
      }

      const statuses = await Promise.all(
        permissions.map((permission) => checkPermissionByType(permission)),
      );

      if (statuses.every((status) => status === 'granted')) {
        return 'granted';
      }
      if (statuses.some((status) => status === 'denied')) {
        return 'denied';
      }
      return 'undetermined';
    },
    [],
  );

  const requestPermissionForSensor = useCallback(async (sensorId: string): Promise<boolean> => {
    const permissions = getSensorPermissions(sensorId);
    if (permissions.length === 0) {
      return true;
    }

    const uniquePermissions = [...new Set(permissions)];

    for (const permission of uniquePermissions) {
      const granted = await requestPermissionByType(permission);
      if (!granted) {
        return false;
      }
    }

    return true;
  }, []);

  const requestNotificationPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      return false;
    }

    const { areNotificationsSupported } = await import('@/utils/notificationsSupport');
    if (!areNotificationsSupported()) {
      return false;
    }

    const proceed = await confirmPermission(getPermissionExplanation('notifications'));
    if (!proceed) {
      return false;
    }

    let Notifications: typeof import('expo-notifications');
    try {
      Notifications = await import('expo-notifications');
    } catch {
      return false;
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.status === PermissionStatus.GRANTED) {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync();
    if (requested.status !== PermissionStatus.GRANTED) {
      showSettingsAlert(
        'Notifications refusées',
        'Activez les notifications dans les paramètres pour recevoir les alertes d\'erreur.',
      );
      return false;
    }

    return true;
  }, []);

  return {
    checkPermissionStatus,
    requestPermissionForSensor,
    requestNotificationPermission,
  };
}

export default usePermissions;
