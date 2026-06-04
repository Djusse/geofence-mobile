import * as Battery from 'expo-battery';
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

import {
  GPS_SENSOR_IDS,
  probeAllCatalogSensors,
  probeSensorAvailability,
} from '@/services/sensors/sensorAvailabilityService';
import { isGpsAvailable } from '@/services/sensors/gpsService';

jest.mock('@/services/sensors/gpsService', () => ({
  isGpsAvailable: jest.fn(),
}));

const mockedIsGpsAvailable = isGpsAvailable as jest.MockedFunction<typeof isGpsAvailable>;

describe('sensorAvailabilityService', () => {
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockedIsGpsAvailable.mockResolvedValue(true);
    (Accelerometer.isAvailableAsync as jest.Mock).mockResolvedValue(true);
    (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.75);
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
  });

  it('marks GPS sensors from isGpsAvailable', async () => {
    mockedIsGpsAvailable.mockResolvedValue(false);

    for (const id of GPS_SENSOR_IDS) {
      await expect(probeSensorAvailability(id)).resolves.toBe(false);
    }

    mockedIsGpsAvailable.mockResolvedValue(true);
    await expect(probeSensorAvailability('gps_position')).resolves.toBe(true);
  });

  it('checks accelerometer hardware availability', async () => {
    (Accelerometer.isAvailableAsync as jest.Mock).mockResolvedValue(false);
    await expect(probeSensorAvailability('accelerometre')).resolves.toBe(false);

    (Accelerometer.isAvailableAsync as jest.Mock).mockResolvedValue(true);
    await expect(probeSensorAvailability('accelerometre')).resolves.toBe(true);
  });

  it('checks battery via level API', async () => {
    (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(-1);
    await expect(probeSensorAvailability('batterie')).resolves.toBe(false);
    await expect(probeSensorAvailability('batterie_etat')).resolves.toBe(false);

    (Battery.getBatteryLevelAsync as jest.Mock).mockResolvedValue(0.5);
    await expect(probeSensorAvailability('batterie')).resolves.toBe(true);
  });

  it('only exposes network on web', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });

    await expect(probeSensorAvailability('reseau_type')).resolves.toBe(true);
    await expect(probeSensorAvailability('gps_position')).resolves.toBe(false);
    await expect(probeSensorAvailability('accelerometre')).resolves.toBe(false);
  });

  it('probes all catalog sensors', async () => {
    const availability = await probeAllCatalogSensors();
    expect(Object.keys(availability)).toHaveLength(8);
    expect(availability.gps_position).toBe(true);
    expect(availability.reseau_type).toBe(true);
  });
});
