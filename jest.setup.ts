import 'react-native-gesture-handler/jestSetup';

jest.mock('expo-location');
jest.mock('expo-sensors');
jest.mock('expo-battery');
jest.mock('expo-network');
jest.mock('expo-brightness');
jest.mock('expo-secure-store');
jest.mock('expo-task-manager');
jest.mock('expo-background-fetch');
jest.mock('expo-notifications');
jest.mock('expo-screen-orientation');
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Les tests vérifient les textes français, quelle que soit la langue de la machine.
jest.mock('@/i18n', () => {
  const actual = jest.requireActual('@/i18n');
  void actual.setLocale('fr');
  return actual;
});
