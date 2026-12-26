import { tr } from '@/i18n';
import { useCallback } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { PermissionStatus } from 'expo-modules-core';

import { requestPermissionForSensor as requestPermissionForSensorCore } from '@/services/permissions/sensorPermissionRequests';
import {
  checkPermissionByType,
  type PermissionCheckStatus,
} from '@/utils/permissionChecks';
import {
  getPermissionExplanation,
  getSensorPermissions,
} from '@/utils/permissions';

export type { PermissionCheckStatus };

function showSettingsAlert(title: string, message: string): void {
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: tr("Ouvrir paramètres"), onPress: () => Linking.openSettings() },
  ]);
}

async function confirmPermission(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(tr("Permission requise"), message, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Continuer', onPress: () => resolve(true) },
    ]);
  });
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
    return requestPermissionForSensorCore(sensorId);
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
        tr("Notifications refusées"),
        tr("Activez les notifications dans les paramètres pour recevoir les alertes d'erreur."),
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
