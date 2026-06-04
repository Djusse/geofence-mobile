const GRAVITY_MS2 = 9.80665;
const SENSOR_READ_TIMEOUT_MS = 3000;

interface ReadableSensor<T> {
  isAvailableAsync(): Promise<boolean>;
  setUpdateInterval(intervalMs: number): void;
  addListener(listener: (measurement: T) => void): { remove(): void };
}

export async function readDeviceSensorOnce<T>(
  sensor: ReadableSensor<T>,
): Promise<T | null> {
  try {
    if (!(await sensor.isAvailableAsync())) {
      return null;
    }

    sensor.setUpdateInterval(100);

    return await new Promise<T | null>((resolve) => {
      let subscription: { remove(): void } | null = null;
      const timeout = setTimeout(() => {
        subscription?.remove();
        resolve(null);
      }, SENSOR_READ_TIMEOUT_MS);

      subscription = sensor.addListener((measurement) => {
        clearTimeout(timeout);
        subscription?.remove();
        resolve(measurement);
      });
    });
  } catch {
    return null;
  }
}

export { GRAVITY_MS2 };
