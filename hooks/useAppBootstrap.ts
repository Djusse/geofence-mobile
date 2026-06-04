import { useEffect, useState } from 'react';

import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';

export function useAppBootstrap(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      await Promise.all([
        useAppStore.getState().hydrateFromStorage(),
        useSensorStore.getState().loadFromStorage(),
      ]);
      await useSensorStore.getState().refreshCatalogAvailability();
      if (mounted) {
        setReady(true);
      }
    }

    void bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  return ready;
}

export default useAppBootstrap;
