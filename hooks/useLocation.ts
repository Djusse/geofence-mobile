import { useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { PermissionStatus } from 'expo-modules-core';

import {
  convertSpeedToKmh,
  transformGPSValue,
} from '@/services/sensors/gpsService';
import { useSensorStore } from '@/store/sensorStore';

const GPS_SENSOR_IDS = new Set([
  'gps_position',
  'gps_vitesse',
  'gps_altitude',
  'gps_cap',
]);

function hasEnabledGpsSensor(activeSensorIds: string[]): boolean {
  return activeSensorIds.some((id) => GPS_SENSOR_IDS.has(id));
}

export function useLocation() {
  const activeSensorIds = useSensorStore((state) => state.activeSensorIds);
  const enabledGps = hasEnabledGpsSensor(activeSensorIds);
  const activeSensorIdsRef = useRef(activeSensorIds);

  useEffect(() => {
    activeSensorIdsRef.current = activeSensorIds;
  }, [activeSensorIds]);

  useEffect(() => {
    if (!enabledGps) {
      return;
    }

    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function startWatching() {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== PermissionStatus.GRANTED || cancelled) {
        return;
      }

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 1,
        },
        (location) => {
          const timestamp = new Date(location.timestamp);
          const activeIds = activeSensorIdsRef.current;
          const { updateValue, updateSparkline } = useSensorStore.getState();

          if (activeIds.includes('gps_position')) {
            updateValue(
              'gps_position',
              transformGPSValue(location.coords),
              timestamp,
            );
          }

          if (activeIds.includes('gps_vitesse')) {
            const speed = convertSpeedToKmh(location.coords.speed);
            updateValue('gps_vitesse', speed, timestamp);
            updateSparkline('gps_vitesse', speed);
          }

          if (activeIds.includes('gps_altitude') && location.coords.altitude != null) {
            updateValue('gps_altitude', location.coords.altitude, timestamp);
            updateSparkline('gps_altitude', location.coords.altitude);
          }

          if (activeIds.includes('gps_cap')) {
            const speed = location.coords.speed;
            const heading =
              speed == null || speed <= 0 ? -1 : (location.coords.heading ?? -1);
            updateValue('gps_cap', heading, timestamp);
            if (heading >= 0) {
              updateSparkline('gps_cap', heading);
            }
          }
        },
      );
    }

    void startWatching();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabledGps]);
}

export default useLocation;
