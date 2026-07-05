import * as Location from 'expo-location';
import { PermissionStatus } from 'expo-modules-core';

import type { GeoJSONPoint } from '@/types/api.types';

let cachedLocation: Location.LocationObject | null = null;
let cacheTimestamp = 0;
const LOCATION_CACHE_TTL_MS = 2000;

export function transformGPSValue(coords: {
  latitude: number;
  longitude: number;
}): GeoJSONPoint {
  return {
    type: 'Point',
    coordinates: [coords.longitude, coords.latitude],
  };
}

export function convertSpeedToKmh(speedMps: number | null | undefined): number {
  if (speedMps == null || speedMps <= 0) {
    return 0;
  }
  return speedMps * 3.6;
}

export async function isGpsAvailable(): Promise<boolean> {
  try {
    return await Location.hasServicesEnabledAsync();
  } catch {
    return false;
  }
}

async function getCurrentLocation(): Promise<Location.LocationObject | null> {
  const now = Date.now();
  if (cachedLocation && now - cacheTimestamp < LOCATION_CACHE_TTL_MS) {
    return cachedLocation;
  }

  if (!(await isGpsAvailable())) {
    return null;
  }

  const { status } = await Location.getForegroundPermissionsAsync();
  if (status !== PermissionStatus.GRANTED) {
    return null;
  }

  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    cachedLocation = location;
    cacheTimestamp = now;
    return location;
  } catch {
    return null;
  }
}

export async function readPosition(): Promise<GeoJSONPoint | null> {
  const location = await getCurrentLocation();
  if (!location) {
    return null;
  }

  return transformGPSValue(location.coords);
}

export async function readSpeed(): Promise<number | null> {
  const location = await getCurrentLocation();
  if (!location) {
    return null;
  }

  return convertSpeedToKmh(location.coords.speed);
}

export async function readAltitude(): Promise<number | null> {
  const location = await getCurrentLocation();
  if (!location || location.coords.altitude == null) {
    return null;
  }

  return location.coords.altitude;
}

export async function readHeading(): Promise<number | null> {
  const location = await getCurrentLocation();
  if (!location) {
    return null;
  }

  const speed = location.coords.speed;
  if (speed == null || speed <= 0) {
    return -1;
  }

  if (location.coords.heading == null) {
    return -1;
  }

  return location.coords.heading;
}

export function clearGpsCache(): void {
  cachedLocation = null;
  cacheTimestamp = 0;
}

export const gpsService = {
  transformGPSValue,
  convertSpeedToKmh,
  isGpsAvailable,
  readPosition,
  readSpeed,
  readAltitude,
  readHeading,
  clearGpsCache,
};

export default gpsService;
