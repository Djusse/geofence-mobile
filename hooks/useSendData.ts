import { tr } from '@/i18n';
import { useEffect, useRef } from 'react';
import * as Network from 'expo-network';

import { mapNetworkStateToStatus } from '@/services/sensors/systemService';
import { resetTransmissionTracking, runTransmissionCycle } from '@/services/transmission/transmissionService';
import { useAppStore } from '@/store/appStore';

export function useSendData() {
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const transmissionIntervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);

  useEffect(() => {
    let mounted = true;

    async function refreshNetworkStatus() {
      try {
        const state = await Network.getNetworkStateAsync();
        if (mounted) {
          useAppStore.getState().setNetworkStatus(mapNetworkStateToStatus(state));
        }
      } catch {
        if (mounted) {
          useAppStore.getState().setNetworkStatus({
            connected: false,
            type: 'AUCUNE',
            label: tr("Hors ligne"),
          });
        }
      }
    }

    void refreshNetworkStatus();
    const subscription = Network.addNetworkStateListener((state) => {
      useAppStore.getState().setNetworkStatus(mapNetworkStateToStatus(state));
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isTransmitting) {
      resetTransmissionTracking();
      return;
    }

    const intervalMs = transmissionIntervalSeconds * 1000;

    void runTransmissionCycle();

    const intervalId = setInterval(() => {
      void runTransmissionCycle();
    }, intervalMs);

    return () => {
      clearInterval(intervalId);
      resetTransmissionTracking();
    };
  }, [isTransmitting, transmissionIntervalSeconds]);
}

export default useSendData;
