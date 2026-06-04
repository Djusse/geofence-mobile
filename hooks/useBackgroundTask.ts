import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

import {
  isBackgroundFetchAvailable,
  isBackgroundTaskRegistered,
  registerBackgroundTask,
  shouldWarnIosBackgroundFrequency,
  unregisterBackgroundTask,
} from '@/services/background/backgroundService';
import { getMinimumActiveFrequency } from '@/services/transmission/transmissionService';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';

export function useBackgroundTask() {
  const [isRegistered, setIsRegistered] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);

  const refreshRegistrationState = useCallback(async () => {
    const [registered, available] = await Promise.all([
      isBackgroundTaskRegistered(),
      isBackgroundFetchAvailable(),
    ]);
    setIsRegistered(registered);
    setIsAvailable(available);
  }, []);

  useEffect(() => {
    void refreshRegistrationState();
  }, [refreshRegistrationState]);

  const start = useCallback(async (): Promise<boolean> => {
    setLastError(null);

    const { networkStatus } = useAppStore.getState();
    const { sensors, activeSensorIds } = useSensorStore.getState();

    if (!networkStatus.connected) {
      setLastError('Réseau indisponible');
      return false;
    }

    if (activeSensorIds.length === 0) {
      setLastError('Aucun capteur actif');
      return false;
    }

    const minimumInterval = getMinimumActiveFrequency(sensors);
    if (!minimumInterval) {
      setLastError('Aucune fréquence de transmission configurée');
      return false;
    }

    if (shouldWarnIosBackgroundFrequency(minimumInterval)) {
      Alert.alert(
        'Fréquence élevée sur iOS',
        'Les fréquences inférieures à 15 minutes ne sont fiables qu\'au premier plan. La transmission en arrière-plan utilisera un intervalle minimum de 15 minutes.',
      );
    }

    const registered = await registerBackgroundTask(minimumInterval);
    if (!registered) {
      const message =
        'Impossible d\'activer le mode arrière-plan. La transmission ne fonctionnera qu\'au premier plan.';
      setLastError(message);
      Alert.alert('Erreur de configuration', message);
      return false;
    }

    useAppStore.getState().startTransmission();
    setIsRegistered(true);

    if (Platform.OS === 'android') {
      setIsAvailable(true);
    } else {
      setIsAvailable(await isBackgroundFetchAvailable());
    }

    return true;
  }, []);

  const stop = useCallback(async (): Promise<void> => {
    await unregisterBackgroundTask();
    useAppStore.getState().stopTransmission();
    setIsRegistered(false);
    setLastError(null);
  }, []);

  return {
    start,
    stop,
    isRegistered,
    isAvailable,
    lastError,
    refreshRegistrationState,
  };
}

export default useBackgroundTask;
