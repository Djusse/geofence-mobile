import { useCallback, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useSensorStore } from '@/store/sensorStore';

export function useSensorAvailability() {
  const refresh = useCallback(async () => {
    await useSensorStore.getState().refreshCatalogAvailability();
  }, []);

  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void refresh();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => subscription.remove();
  }, [refresh]);
}

export default useSensorAvailability;
