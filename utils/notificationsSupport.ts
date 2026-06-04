import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

export type NotificationsModule = typeof import('expo-notifications');

/** Expo Go (SDK 53+) ne charge plus expo-notifications sur Android. */
export function areNotificationsSupported(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }

  return Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}

export async function loadNotificationsModule(): Promise<NotificationsModule | null> {
  if (!areNotificationsSupported()) {
    return null;
  }

  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}
