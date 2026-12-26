/**
 * Demandes de permissions capteurs (hors hook React).
 * Utilisé par l'import QR et l'écran Capteurs.
 */

import { tr } from '@/i18n';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { PermissionStatus } from 'expo-modules-core';
import { Alert, Linking } from 'react-native';

import {
  getPermissionExplanation,
  getSensorPermissions,
  type SensorPermissionType,
} from '@/utils/permissions';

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

async function requestLocationPermissions(): Promise<boolean> {
  const proceed = await confirmPermission(getPermissionExplanation('location_foreground'));
  if (!proceed) {
    return false;
  }

  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== PermissionStatus.GRANTED) {
    showSettingsAlert(
      tr("Localisation refusée"),
      tr("Autorisez la localisation dans les paramètres pour activer les capteurs GPS."),
    );
    return false;
  }

  const proceedBackground = await confirmPermission(
    getPermissionExplanation('location_background'),
  );
  if (!proceedBackground) {
    Alert.alert(
      tr("Localisation limitée"),
      tr("Sans accès « Toujours », le GPS ne fonctionnera qu'au premier plan."),
    );
    return true;
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== PermissionStatus.GRANTED) {
    Alert.alert(
      tr("Localisation limitée"),
      tr("Seul l'accès « Lors de l'utilisation » a été accordé. Le GPS ne fonctionnera pas en arrière-plan."),
    );
  }

  return true;
}

async function requestMotionPermission(): Promise<boolean> {
  const proceed = await confirmPermission(getPermissionExplanation('motion'));
  if (!proceed) {
    return false;
  }

  const response = await Accelerometer.requestPermissionsAsync();
  if (response.status !== PermissionStatus.GRANTED) {
    showSettingsAlert(
      tr("Capteurs de mouvement refusés"),
      tr("Autorisez l'accès aux capteurs de mouvement dans les paramètres."),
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

export async function requestPermissionForSensor(sensorId: string): Promise<boolean> {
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
}

export async function hasSensorPermissionGranted(sensorId: string): Promise<boolean> {
  const permissions = getSensorPermissions(sensorId);
  if (permissions.length === 0) {
    return true;
  }

  for (const permission of permissions) {
    if (permission === 'location_foreground') {
      const status = await Location.getForegroundPermissionsAsync();
      if (status.status !== PermissionStatus.GRANTED) {
        return false;
      }
      continue;
    }
    if (permission === 'location_background') {
      const foreground = await Location.getForegroundPermissionsAsync();
      if (foreground.status !== PermissionStatus.GRANTED) {
        return false;
      }
      continue;
    }
    if (permission === 'motion') {
      const status = await Accelerometer.getPermissionsAsync();
      if (status.status !== PermissionStatus.GRANTED) {
        return false;
      }
    }
  }

  return true;
}
