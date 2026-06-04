import { useEffect, useRef } from 'react';
import * as Network from 'expo-network';

import { mapNetworkStateToStatus } from '@/services/sensors/systemService';
import {
  getMinimumActiveFrequency,
  resetTransmissionTracking,
  runTransmissionCycle,
} from '@/services/transmission/transmissionService';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';

export function useSendData() {
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const sensors = useSensorStore((state) => state.sensors);
  const sensorsRef = useRef(sensors);

  useEffect(() => {
    sensorsRef.current = sensors;
  }, [sensors]);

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
            label: 'Hors ligne',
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

    const minimumIntervalMs =
      (getMinimumActiveFrequency(sensorsRef.current) ?? 10) * 1000;

    void runTransmissionCycle();

    const intervalId = setInterval(() => {
      void runTransmissionCycle();
    }, minimumIntervalMs);

    return () => {
      clearInterval(intervalId);
      resetTransmissionTracking();
    };
  }, [isTransmitting]);
}

export default useSendData;
