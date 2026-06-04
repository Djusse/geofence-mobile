import { Platform } from 'react-native';

async function runHaptic(
  type: 'light' | 'medium' | 'success' | 'warning' | 'error',
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const Haptics = await import('expo-haptics');
    switch (type) {
      case 'light':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'medium':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'success':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'warning':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'error':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
    }
  } catch {
    // Haptics unavailable (simulator, missing module)
  }
}

export const haptics = {
  light: () => void runHaptic('light'),
  medium: () => void runHaptic('medium'),
  success: () => void runHaptic('success'),
  warning: () => void runHaptic('warning'),
  error: () => void runHaptic('error'),
};
