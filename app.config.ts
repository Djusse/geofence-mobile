import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Yowfencer Mobile',
  slug: 'geofence-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'geofencemobile',
  // Demandes d'autorisation iOS en anglais (le français est la langue par défaut).
  locales: { en: './locales/en.json' },
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.geofence.mobile',
    infoPlist: {
      NSCameraUsageDescription:
        'Yowfencer Mobile utilise la caméra pour scanner le QR code du lien d\'envoi.',
      NSLocationWhenInUseUsageDescription:
        'Yowfencer Mobile utilise votre position pour l\'envoyer à l\'API Yowfencer.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'Yowfencer Mobile doit accéder à votre position en arrière-plan pour continuer la transmission.',
      NSMotionUsageDescription:
        'Yowfencer Mobile utilise l\'accéléromètre pour mesurer l\'accélération du téléphone.',
      UIBackgroundModes: ['location', 'fetch', 'processing'],
    },
  },
  android: {
    package: 'com.geofence.mobile',
    adaptiveIcon: {
      backgroundColor: '#DBEAFE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'CAMERA',
      'INTERNET',
      'ACCESS_NETWORK_STATE',
      'BODY_SENSORS',
      'FOREGROUND_SERVICE',
      'RECEIVE_BOOT_COMPLETED',
      'POST_NOTIFICATIONS',
    ],
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-build-properties',
      {
        android: {
          gradleWrapperVersion: '8.10.2',
          usesCleartextTraffic: true,
        },
        ios: {
          // ATS : autorise HTTP vers 192.168.x.x, 172.16.x.x, etc. (build release)
          infoPlist: {
            NSAppTransportSecurity: {
              NSAllowsLocalNetworking: true,
            },
          },
        },
      },
    ],
    './plugins/withLanNetworking.js',
    'expo-secure-store',
    [
      'expo-camera',
      {
        cameraPermission:
          'Yowfencer Mobile utilise la caméra pour scanner le QR code du lien d\'envoi.',
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Yowfencer Mobile doit accéder à votre position en arrière-plan pour continuer la transmission.',
        isAndroidBackgroundLocationEnabled: true,
        isIosBackgroundLocationEnabled: true,
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/icon.png',
        color: '#2563EB',
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#F8FAFC',
      },
    ],
    [
      'expo-screen-orientation',
      {
        initialOrientation: 'PORTRAIT_UP',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: {
      projectId: "03a0fbfb-a4fa-42ba-84c5-c2649bbbbc47"
    }
  }
});
