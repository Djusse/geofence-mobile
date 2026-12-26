import { Accelerometer } from 'expo-sensors';

import { GRAVITY_MS2, readDeviceSensorOnce } from './sensorReader';

export function calculateAccelMagnitude(
  accel: { x: number; y: number; z: number },
  fromGForce = false,
): number {
  const magnitude = Math.sqrt(accel.x ** 2 + accel.y ** 2 + accel.z ** 2);
  return fromGForce ? magnitude * GRAVITY_MS2 : magnitude;
}

export async function readAccelerometer(): Promise<number | null> {
  const reading = await readDeviceSensorOnce(Accelerometer);
  if (!reading) {
    return null;
  }

  return calculateAccelMagnitude(reading, true);
}
