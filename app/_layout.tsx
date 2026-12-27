import { restoreLocale, tr, useLocale } from '@/i18n';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, router, type Href } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import '@/services/background/backgroundService';

import { colors } from '@/constants/theme';
import { ToastHost } from '@/components/common/ToastHost';
import {
  configureNotifications,
  setupNotificationNavigation,
} from '@/services/notifications/notificationService';

export { ErrorBoundary } from 'expo-router';

const LightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.surface,
    card: colors.white,
    text: colors.ink,
    border: colors.border,
  },
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const locale = useLocale();
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    void restoreLocale();
  }, []);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      void configureNotifications();
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    let removeListener: (() => void) | undefined;

    void setupNotificationNavigation(() => {
      router.push('/logs' as Href);
    }).then((cleanup) => {
      removeListener = cleanup;
    });

    return () => {
      removeListener?.();
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  // La clé redessine tous les écrans au changement de langue.
  return (
    <ThemeProvider key={locale} value={LightTheme}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="dashboard" options={{ headerShown: true, title: 'Yowfencer' }} />
        <Stack.Screen name="logs" options={{ headerShown: true, title: tr("Historique") }} />
        <Stack.Screen
          name="settings"
          options={{ presentation: 'modal', headerShown: true, title: tr("Réglages") }}
        />
        <Stack.Screen
          name="sensor/[id]"
          options={{ presentation: 'modal', headerShown: true, title: tr("Mesure") }}
        />
      </Stack>
      <ToastHost />
    </ThemeProvider>
  );
}
