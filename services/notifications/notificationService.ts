import { intlLocale, tr } from '@/i18n';
import { Platform } from 'react-native';

import {
  areNotificationsSupported,
  loadNotificationsModule,
} from '@/utils/notificationsSupport';

export const ERROR_CHANNEL_ID = 'geofence-errors';

export async function configureNotifications(): Promise<void> {
  const Notifications = await loadNotificationsModule();
  if (!Notifications) {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ERROR_CHANNEL_ID, {
      name: tr("Erreurs Yowfencer"),
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function sendErrorNotification(
  errorType: string,
  timestamp: Date,
): Promise<void> {
  const Notifications = await loadNotificationsModule();
  if (!Notifications) {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: tr("Yowfencer - Erreur d'envoi"),
      body: `${errorType} — ${timestamp.toLocaleString(intlLocale())}`,
      sound: 'default',
      data: { screen: 'logs' },
      ...(Platform.OS === 'android' ? { channelId: ERROR_CHANNEL_ID } : {}),
    },
    trigger: null,
  });
}

export async function setupNotificationNavigation(
  onNavigateToLogs: () => void,
): Promise<(() => void) | undefined> {
  const Notifications = await loadNotificationsModule();
  if (!Notifications) {
    return undefined;
  }

  const handleNotificationNavigation = (screen?: unknown) => {
    if (screen === 'logs') {
      onNavigateToLogs();
    }
  };

  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    handleNotificationNavigation(response.notification.request.content.data?.screen);
  });

  const lastResponse = await Notifications.getLastNotificationResponseAsync();
  if (lastResponse) {
    handleNotificationNavigation(lastResponse.notification.request.content.data?.screen);
  }

  return () => subscription.remove();
}

export const notificationService = {
  areNotificationsSupported,
  configureNotifications,
  sendErrorNotification,
  setupNotificationNavigation,
};

export default notificationService;
