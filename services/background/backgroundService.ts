import { Platform } from 'react-native';
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import {
  BACKGROUND_TASK_NAME,
  IOS_BACKGROUND_MIN_FREQUENCY_SECONDS,
} from '@/constants/config';
import { runTransmissionCycle } from '@/services/transmission/transmissionService';

TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    await runTransmissionCycle();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export function shouldWarnIosBackgroundFrequency(minimumIntervalSeconds: number): boolean {
  return Platform.OS === 'ios' && minimumIntervalSeconds < IOS_BACKGROUND_MIN_FREQUENCY_SECONDS;
}

export function getEffectiveBackgroundInterval(minimumIntervalSeconds: number): number {
  if (Platform.OS === 'ios') {
    return Math.max(minimumIntervalSeconds, IOS_BACKGROUND_MIN_FREQUENCY_SECONDS);
  }
  return minimumIntervalSeconds;
}

export async function isBackgroundFetchAvailable(): Promise<boolean> {
  try {
    const status = await BackgroundFetch.getStatusAsync();
    return status === BackgroundFetch.BackgroundFetchStatus.Available;
  } catch {
    return false;
  }
}

export async function isBackgroundTaskRegistered(): Promise<boolean> {
  try {
    return await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
  } catch {
    return false;
  }
}

export async function registerBackgroundTask(
  minimumIntervalSeconds: number,
): Promise<boolean> {
  try {
    const alreadyRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
    if (!alreadyRegistered) {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
        minimumInterval: getEffectiveBackgroundInterval(minimumIntervalSeconds),
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }
    return true;
  } catch (error) {
    console.error('Failed to register background task:', error);
    return false;
  }
}

export async function unregisterBackgroundTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
    }
  } catch (error) {
    console.error('Failed to unregister background task:', error);
  }
}

export const backgroundService = {
  shouldWarnIosBackgroundFrequency,
  getEffectiveBackgroundInterval,
  isBackgroundFetchAvailable,
  isBackgroundTaskRegistered,
  registerBackgroundTask,
  unregisterBackgroundTask,
};

export default backgroundService;
